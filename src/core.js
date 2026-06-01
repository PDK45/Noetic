// src/core.js — Noetic Core Engine
// Orchestrates the full extension lifecycle:
// Shadow DOM setup → adapter detection → UI wiring → hotkeys → note management.

import { YouTubeAdapter } from './adapters/youtube.js';
import {
  loadNotes, createNote, updateNote, deleteNote,
  exportToMarkdown, formatTimestamp
} from './notes.js';
import {
  buildSidebarHTML, buildNoteCard, buildEmptyState,
  showToast, showSpeedHUD, updateSpeedDisplay,
  updateTimestampBadge, updateNotesCount
} from './ui.js';

// Speed preset steps for [ and ] hotkeys
const SPEED_STEP = 0.25;
const SPEED_MIN  = 0.25;
const SPEED_MAX  = 4.0;
const SPEED_PRESETS = [0.75, 1, 1.25, 1.5, 2];

export class NoeticCore {
  constructor() {
    this.adapter       = null;
    this.shadowRoot    = null;
    this.hostEl        = null;
    this.notes         = [];
    this.isOpen        = false;
    this.initialized   = false;
    this.currentVideoId = null;
    this._timestampInterval = null;
    this._retryTimer        = null;
  }

  // ── Initializer ─────────────────────────────────────────────────────────
  async init() {
    // Only run on YouTube watch pages
    if (!YouTubeAdapter.canHandle()) return;

    // Wait for the YouTube video element to be ready
    const videoEl = await this._waitForVideo();
    if (!videoEl) {
      console.warn('[Noetic] No video element found after retries. Aborting.');
      return;
    }

    this.adapter = new YouTubeAdapter(videoEl);
    this.currentVideoId = this.adapter.getVideoId();

    // Build the Shadow DOM container
    this._buildShadowDOM();

    // Load existing notes for this video
    this.notes = await loadNotes(this.currentVideoId);

    // Wire up all UI interactions
    this._wireUI();

    // Bind global keyboard shortcuts
    this._bindHotkeys();

    // Start real-time timestamp updates
    this._startTimestampSync();

    // Render initial notes list
    this._renderNotesList();

    // Sync video title (may need a brief delay for YouTube's dynamic rendering)
    this._syncVideoTitle();

    this.initialized = true;
    console.log(`[Noetic] Initialized for video: ${this.currentVideoId}`);
  }

  // ── Teardown (called on YouTube navigation) ─────────────────────────────
  destroy() {
    this._stopTimestampSync();
    if (this._retryTimer) clearTimeout(this._retryTimer);
    if (this.hostEl && this.hostEl.parentNode) {
      this.hostEl.parentNode.removeChild(this.hostEl);
    }
    this.initialized = false;
    this.adapter = null;
    this.shadowRoot = null;
    this.hostEl = null;
    console.log('[Noetic] Destroyed.');
  }

  // ── Wait for YouTube Video Element ──────────────────────────────────────
  _waitForVideo(maxAttempts = 30, intervalMs = 500) {
    return new Promise((resolve) => {
      let attempts = 0;
      const check = () => {
        const el = YouTubeAdapter.findVideoElement();
        if (el) {
          resolve(el);
        } else if (++attempts < maxAttempts) {
          this._retryTimer = setTimeout(check, intervalMs);
        } else {
          resolve(null);
        }
      };
      check();
    });
  }

  // ── Shadow DOM Setup ─────────────────────────────────────────────────────
  _buildShadowDOM() {
    // Host element injected into the real page body
    this.hostEl = document.createElement('div');
    this.hostEl.id = 'noetic-root';
    this.hostEl.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;z-index:2147483639;pointer-events:none;';
    document.body.appendChild(this.hostEl);

    // Closed shadow DOM for full CSS isolation
    this.shadowRoot = this.hostEl.attachShadow({ mode: 'closed' });

    // Inject CSS via a <link> pointing to the web-accessible stylesheet
    const styleLink = document.createElement('link');
    styleLink.rel = 'stylesheet';
    styleLink.href = chrome.runtime.getURL('src/styles/sidebar.css');
    this.shadowRoot.appendChild(styleLink);

    // Inject sidebar HTML
    const wrapper = document.createElement('div');
    wrapper.innerHTML = buildSidebarHTML();
    this.shadowRoot.appendChild(wrapper);

    // Allow pointer events on the actual UI elements
    this.hostEl.style.pointerEvents = 'none';

    // Make all elements inside the shadow root interactive
    const sidebar = this.shadowRoot.getElementById('noetic-sidebar');
    const trigger = this.shadowRoot.getElementById('noetic-trigger');
    if (sidebar) sidebar.style.pointerEvents = 'all';
    if (trigger) trigger.style.pointerEvents = 'all';
  }

  // ── Wire All UI Interactions ─────────────────────────────────────────────
  _wireUI() {
    const sr = this.shadowRoot;

    // Trigger button → open sidebar
    sr.getElementById('noetic-trigger').addEventListener('click', () => this.open());

    // Close button → close sidebar
    sr.getElementById('noetic-close-btn').addEventListener('click', () => this.close());

    // Timestamp badge → seek video to current note-compose timestamp
    sr.getElementById('noetic-timestamp-badge').addEventListener('click', () => {
      if (this.adapter) {
        const t = this.adapter.getCurrentTime();
        this.adapter.seekTo(t); // No-op seek but good UX signal
      }
    });

    // Speed preset buttons
    sr.querySelectorAll('.noetic-speed-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const speed = parseFloat(btn.dataset.speed);
        this._setSpeed(speed);
      });
    });

    // Note input: Ctrl+Enter to save
    const input = sr.getElementById('noetic-note-input');
    input.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        this._saveCurrentNote();
      }
    });

    // Save button
    sr.getElementById('noetic-save-btn').addEventListener('click', () => {
      this._saveCurrentNote();
    });

    // Copy Markdown button
    sr.getElementById('noetic-copy-btn').addEventListener('click', async () => {
      await this._copyMarkdown();
    });

    // Download Markdown button
    sr.getElementById('noetic-download-btn').addEventListener('click', async () => {
      await this._downloadMarkdown();
    });

    // Notes list: event delegation for timestamp seek, edit, delete
    sr.getElementById('noetic-notes-list').addEventListener('click', (e) => {
      // Seek via timestamp pill
      const pill = e.target.closest('.noetic-timestamp-pill');
      if (pill) {
        const seconds = parseFloat(pill.dataset.seconds);
        this.adapter.seekTo(seconds);
        return;
      }

      // Edit button
      const editBtn = e.target.closest('.noetic-icon-btn.edit');
      if (editBtn) {
        const card = editBtn.closest('.noetic-note-card');
        this._enterEditMode(card);
        return;
      }

      // Delete button
      const delBtn = e.target.closest('.noetic-icon-btn.delete');
      if (delBtn) {
        const card = delBtn.closest('.noetic-note-card');
        this._deleteNote(card.dataset.noteId);
        return;
      }
    });
  }

  // ── Open / Close ──────────────────────────────────────────────────────────
  open() {
    this.isOpen = true;
    const sidebar = this.shadowRoot.getElementById('noetic-sidebar');
    const trigger = this.shadowRoot.getElementById('noetic-trigger');
    sidebar.classList.add('open');
    trigger.classList.add('hidden');
    // Set pointer events on host so sidebar is interactive
    this.hostEl.style.pointerEvents = 'all';
  }

  close() {
    this.isOpen = false;
    const sidebar = this.shadowRoot.getElementById('noetic-sidebar');
    const trigger = this.shadowRoot.getElementById('noetic-trigger');
    sidebar.classList.remove('open');
    trigger.classList.remove('hidden');
    this.hostEl.style.pointerEvents = 'none';
    // Re-enable pointer events on trigger only
    trigger.style.pointerEvents = 'all';
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  // ── Speed Control ────────────────────────────────────────────────────────
  _setSpeed(speed) {
    const actual = this.adapter.setPlaybackSpeed(speed);
    const rounded = Math.round(actual * 100) / 100;
    updateSpeedDisplay(this.shadowRoot, rounded);
    showSpeedHUD(rounded);
  }

  _adjustSpeed(delta) {
    const current = this.adapter.getPlaybackSpeed();
    const next = Math.min(SPEED_MAX, Math.max(SPEED_MIN, Math.round((current + delta) * 100) / 100));
    this._setSpeed(next);
  }

  // ── Note Save ────────────────────────────────────────────────────────────
  async _saveCurrentNote() {
    const input = this.shadowRoot.getElementById('noetic-note-input');
    const content = input.value.trim();

    if (!content) {
      showToast(this.shadowRoot, 'Please write something before saving.', 'error');
      input.focus();
      return;
    }

    const timestamp = this.adapter.getCurrentTime();
    const newNote = await createNote(this.currentVideoId, timestamp, content);
    this.notes = await loadNotes(this.currentVideoId);

    input.value = '';
    this._renderNotesList();
    showToast(this.shadowRoot, `Note saved at ${formatTimestamp(timestamp)}`, 'success');
  }

  // ── Edit Mode ─────────────────────────────────────────────────────────────
  _enterEditMode(cardEl) {
    const noteId = cardEl.dataset.noteId;
    const note   = this.notes.find((n) => n.id === noteId);
    if (!note) return;

    const body = cardEl.querySelector('.noetic-note-card-body');
    body.innerHTML = `
      <textarea class="noetic-note-edit-input">${note.content}</textarea>
      <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:8px;">
        <button class="noetic-export-btn noetic-cancel-edit" style="font-size:11px;">Cancel</button>
        <button class="noetic-export-btn noetic-confirm-edit" style="font-size:11px;color:hsl(263,80%,72%);border-color:hsl(263,80%,40%);">Save</button>
      </div>
    `;

    const textarea = body.querySelector('.noetic-note-edit-input');
    textarea.focus();
    textarea.selectionStart = textarea.value.length;

    body.querySelector('.noetic-cancel-edit').addEventListener('click', () => {
      this._renderNotesList();
    });

    body.querySelector('.noetic-confirm-edit').addEventListener('click', async () => {
      const newContent = textarea.value.trim();
      if (!newContent) return;
      await updateNote(this.currentVideoId, noteId, newContent);
      this.notes = await loadNotes(this.currentVideoId);
      this._renderNotesList();
      showToast(this.shadowRoot, 'Note updated.', 'success');
    });
  }

  // ── Delete Note ───────────────────────────────────────────────────────────
  async _deleteNote(noteId) {
    await deleteNote(this.currentVideoId, noteId);
    this.notes = await loadNotes(this.currentVideoId);
    this._renderNotesList();
    showToast(this.shadowRoot, 'Note deleted.', 'success');
  }

  // ── Render Notes List ─────────────────────────────────────────────────────
  _renderNotesList() {
    const list = this.shadowRoot.getElementById('noetic-notes-list');
    list.innerHTML = '';

    if (this.notes.length === 0) {
      list.appendChild(buildEmptyState());
    } else {
      this.notes.forEach((note) => {
        list.appendChild(buildNoteCard(note, this.adapter));
      });
    }

    updateNotesCount(this.shadowRoot, this.notes.length);
  }

  // ── Export Helpers ────────────────────────────────────────────────────────
  async _copyMarkdown() {
    if (this.notes.length === 0) {
      showToast(this.shadowRoot, 'No notes to copy yet.', 'error');
      return;
    }
    const md = await exportToMarkdown(
      this.currentVideoId,
      this.adapter.getVideoTitle(),
      this.adapter.getVideoUrl(),
      (s) => this.adapter.buildTimestampUrl(s)
    );
    try {
      await navigator.clipboard.writeText(md);
      showToast(this.shadowRoot, 'Notes copied as Markdown!', 'success');
    } catch {
      showToast(this.shadowRoot, 'Could not copy. Try downloading instead.', 'error');
    }
  }

  async _downloadMarkdown() {
    if (this.notes.length === 0) {
      showToast(this.shadowRoot, 'No notes to export yet.', 'error');
      return;
    }
    const md = await exportToMarkdown(
      this.currentVideoId,
      this.adapter.getVideoTitle(),
      this.adapter.getVideoUrl(),
      (s) => this.adapter.buildTimestampUrl(s)
    );
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `noetic-${this.currentVideoId}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(this.shadowRoot, 'Notes exported as .md file!', 'success');
  }

  // ── Real-Time Timestamp Sync ──────────────────────────────────────────────
  _startTimestampSync() {
    this._timestampInterval = setInterval(() => {
      if (this.adapter) {
        updateTimestampBadge(this.shadowRoot, this.adapter.getCurrentTime());
        // Sync the active speed preset button
        const current = this.adapter.getPlaybackSpeed();
        const rounded = Math.round(current * 100) / 100;
        updateSpeedDisplay(this.shadowRoot, rounded);
      }
    }, 500);
  }

  _stopTimestampSync() {
    if (this._timestampInterval) {
      clearInterval(this._timestampInterval);
      this._timestampInterval = null;
    }
  }

  // ── Sync Video Title (YouTube renders this dynamically) ──────────────────
  _syncVideoTitle() {
    const update = () => {
      const titleEl = this.shadowRoot.getElementById('noetic-video-title');
      if (titleEl && this.adapter) {
        const title = this.adapter.getVideoTitle();
        titleEl.textContent = title;
        titleEl.title = title;
      }
    };
    update();
    // Retry after short delay in case YouTube's DOM isn't ready
    setTimeout(update, 1500);
    setTimeout(update, 4000);
  }

  // ── Global Keyboard Shortcuts ─────────────────────────────────────────────
  _bindHotkeys() {
    document.addEventListener('keydown', (e) => {
      // Alt+N → Toggle sidebar & focus note input
      if (e.altKey && e.key === 'n') {
        e.preventDefault();
        if (!this.isOpen) this.open();
        const input = this.shadowRoot.getElementById('noetic-note-input');
        if (input) setTimeout(() => input.focus(), 50);
        return;
      }

      // Don't intercept hotkeys when user is typing in an input
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || document.activeElement?.isContentEditable) {
        // Only allow hotkeys inside our own shadow DOM textarea
        if (!this.shadowRoot.contains(document.activeElement)) return;
      }

      // Alt+[ → Speed down
      if (e.altKey && e.key === '[') {
        e.preventDefault();
        this._adjustSpeed(-SPEED_STEP);
        return;
      }

      // Alt+] → Speed up
      if (e.altKey && e.key === ']') {
        e.preventDefault();
        this._adjustSpeed(+SPEED_STEP);
        return;
      }
    });
  }
}
