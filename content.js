// content.js — Noetic (Self-Contained, No ES Module Imports Required)
(function () {
  'use strict';

  if (window.__noeticLoaded) return;
  window.__noeticLoaded = true;

  // ── CONSTANTS ──────────────────────────────────────────────────────────
  const STORAGE_PREFIX = 'noetic_notes_';
  const SPEED_STEP = 0.25;
  const SPEED_MIN = 0.25;
  const SPEED_MAX = 4.0;
  const CSS_URL = chrome.runtime.getURL('src/styles/sidebar.css');

  // ── ICONS ──────────────────────────────────────────────────────────────
  const I = {
    logo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>`,
    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    save: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    copy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>`,
    bookmark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    alert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    zap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  };

  // ── UTILS ──────────────────────────────────────────────────────────────
  function formatTimestamp(totalSeconds) {
    const s = Math.floor(totalSeconds);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    const mm = String(m).padStart(2, '0');
    const ss = String(sec).padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  function renderMarkdown(text) {
    let h = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    h = h.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
    h = h.replace(/`([^`]+)`/g, '<code>$1</code>');
    h = h.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    h = h.replace(/\*(.+?)\*/g, '<em>$1</em>');
    h = h.replace(/\n/g, '<br>');
    return h;
  }

  function genId() {
    return `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  // ── STORAGE ────────────────────────────────────────────────────────────
  function storageKey(videoId) { return `${STORAGE_PREFIX}${videoId}`; }

  function loadNotes(videoId) {
    return new Promise(resolve => {
      chrome.storage.local.get([storageKey(videoId)], result => {
        const n = result[storageKey(videoId)];
        resolve(Array.isArray(n) ? n : []);
      });
    });
  }

  function saveNotes(videoId, notes) {
    return new Promise(resolve => {
      chrome.storage.local.set({ [storageKey(videoId)]: notes }, resolve);
    });
  }

  async function createNote(videoId, timestamp, content) {
    const notes = await loadNotes(videoId);
    const note = { id: genId(), timestamp: Math.floor(timestamp * 10) / 10, content: content.trim(), createdAt: Date.now() };
    notes.push(note);
    notes.sort((a, b) => a.timestamp - b.timestamp);
    await saveNotes(videoId, notes);
    return note;
  }

  async function updateNote(videoId, noteId, content) {
    const notes = await loadNotes(videoId);
    const idx = notes.findIndex(n => n.id === noteId);
    if (idx !== -1) { notes[idx].content = content.trim(); notes[idx].updatedAt = Date.now(); await saveNotes(videoId, notes); }
  }

  async function deleteNote(videoId, noteId) {
    const notes = await loadNotes(videoId);
    await saveNotes(videoId, notes.filter(n => n.id !== noteId));
  }

  async function exportMarkdown(videoId, title, videoUrl, tsUrlFn) {
    const notes = await loadNotes(videoId);
    if (!notes.length) return '';
    const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const header = `# 📝 Notes: ${title}\n\n> **Source:** [${videoUrl}](${videoUrl})\n> **Exported:** ${date}\n> **Total Notes:** ${notes.length}\n\n---\n\n`;
    const lines = notes.map(n => `### ⏱️ [${formatTimestamp(n.timestamp)}](${tsUrlFn(n.timestamp)})\n\n${n.content || '_(empty)_'}\n`);
    return header + lines.join('\n---\n\n');
  }

  // ── YOUTUBE ADAPTER ────────────────────────────────────────────────────
  function findVideoEl() {
    return document.querySelector('video.video-stream.html5-main-video') ||
           document.querySelector('video.html5-main-video') ||
           document.querySelector('#movie_player video') ||
           document.querySelector('video');
  }

  function getVideoId() {
    return new URLSearchParams(window.location.search).get('v') || 'unknown';
  }

  function getVideoTitle() {
    const el = document.querySelector('h1.ytd-watch-metadata yt-formatted-string') ||
               document.querySelector('#title h1 yt-formatted-string') ||
               document.querySelector('ytd-watch-metadata h1');
    if (el && el.textContent.trim()) return el.textContent.trim();
    return document.title.replace(/ - YouTube$/, '').trim() || 'YouTube Video';
  }

  function getVideoUrl(videoId) { return `https://www.youtube.com/watch?v=${videoId}`; }
  function buildTsUrl(videoId, seconds) { return `https://www.youtube.com/watch?v=${videoId}&t=${Math.floor(seconds)}s`; }

  // ── HUD ────────────────────────────────────────────────────────────────
  let hudEl = null, hudTimer = null;
  function showSpeedHUD(speed) {
    if (!hudEl) {
      hudEl = document.createElement('div');
      hudEl.id = 'noetic-speed-hud';
      Object.assign(hudEl.style, {
        position:'fixed', left:'50%', top:'30%', transform:'translate(-50%,-50%)',
        zIndex:'2147483643', background:'rgba(15,23,42,0.90)',
        backdropFilter:'blur(12px)', border:'1px solid rgba(139,92,246,0.4)',
        borderRadius:'12px', padding:'12px 24px',
        fontFamily:"'JetBrains Mono',monospace", fontSize:'22px',
        fontWeight:'800', color:'hsl(263,80%,72%)',
        boxShadow:'0 8px 40px rgba(0,0,0,0.6)', pointerEvents:'none',
        opacity:'0', transition:'opacity 180ms ease', userSelect:'none',
      });
      document.body.appendChild(hudEl);
    }
    hudEl.textContent = `${speed}×`;
    hudEl.style.opacity = '1';
    if (hudTimer) clearTimeout(hudTimer);
    hudTimer = setTimeout(() => { if (hudEl) hudEl.style.opacity = '0'; }, 900);
  }

  // ── SIDEBAR HTML ───────────────────────────────────────────────────────
  function buildSidebarHTML() {
    return `
      <button id="noetic-trigger" title="Open Noetic (Alt+N)">${I.bookmark}</button>
      <div id="noetic-sidebar" role="complementary" aria-label="Noetic Notes">
        <div id="noetic-header">
          <div id="noetic-logo">${I.logo}<span id="noetic-logo-text">Noetic</span></div>
          <span id="noetic-video-title">Loading...</span>
          <button id="noetic-close-btn">${I.close}</button>
        </div>
        <div id="noetic-speed-bar">
          <span class="noetic-speed-label">Speed</span>
          <button class="noetic-speed-btn" data-speed="0.75">0.75×</button>
          <button class="noetic-speed-btn" data-speed="1">1×</button>
          <button class="noetic-speed-btn" data-speed="1.25">1.25×</button>
          <button class="noetic-speed-btn" data-speed="1.5">1.5×</button>
          <button class="noetic-speed-btn" data-speed="2">2×</button>
          <div id="noetic-speed-display">1×</div>
        </div>
        <div id="noetic-composer">
          <div id="noetic-composer-header">
            <span id="noetic-composer-label">New Note</span>
            <button id="noetic-timestamp-badge">${I.clock}<span id="noetic-timestamp-value">00:00</span></button>
          </div>
          <textarea id="noetic-note-input" placeholder="Type your note... (Markdown supported: **bold**, *italic*, \`code\`)" spellcheck="true"></textarea>
          <div id="noetic-composer-actions">
            <span id="noetic-composer-hint">Press <kbd>Alt</kbd>+<kbd>N</kbd> to focus &bull; <kbd>Ctrl</kbd>+<kbd>Enter</kbd> to save</span>
            <button id="noetic-save-btn">${I.save} Save</button>
          </div>
        </div>
        <div id="noetic-notes-section">
          <div id="noetic-notes-header">
            <span id="noetic-notes-count">Notes: <span>0</span></span>
            <div style="display:flex;gap:6px">
              <button class="noetic-export-btn" id="noetic-copy-btn">${I.copy} Copy MD</button>
              <button class="noetic-export-btn" id="noetic-download-btn">${I.download} Export</button>
            </div>
          </div>
          <div id="noetic-notes-list" role="list"></div>
        </div>
      </div>
      <div id="noetic-toast" role="status">
        <span id="noetic-toast-icon"></span>
        <span id="noetic-toast-msg"></span>
      </div>`;
  }

  function buildNoteCard(note) {
    const ts = formatTimestamp(note.timestamp);
    const el = document.createElement('div');
    el.className = 'noetic-note-card';
    el.dataset.noteId = note.id;
    el.setAttribute('role', 'listitem');
    el.innerHTML = `
      <div class="noetic-note-card-header">
        <button class="noetic-timestamp-pill" data-seconds="${note.timestamp}" title="Jump to ${ts}">${I.clock}${ts}</button>
        <div class="noetic-note-card-actions">
          <button class="noetic-icon-btn edit" title="Edit">${I.edit}</button>
          <button class="noetic-icon-btn delete" title="Delete">${I.trash}</button>
        </div>
      </div>
      <div class="noetic-note-card-body">
        <div class="noetic-note-content">${renderMarkdown(note.content || '')}</div>
      </div>`;
    return el;
  }

  function buildEmptyState() {
    const el = document.createElement('div');
    el.id = 'noetic-empty-state';
    el.innerHTML = `${I.bookmark}<p><strong>No notes yet</strong>Press <strong>Alt + N</strong> to capture your first timestamped insight.</p>`;
    return el;
  }

  // ── TOAST ──────────────────────────────────────────────────────────────
  let toastTimer = null;
  function showToast(sr, msg, type = 'success') {
    const toast = sr.getElementById('noetic-toast');
    if (!toast) return;
    sr.getElementById('noetic-toast-icon').innerHTML = type === 'success' ? I.check : I.alert;
    sr.getElementById('noetic-toast-msg').textContent = msg;
    toast.className = `show ${type}`;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.className = ''; }, 2800);
  }

  // ── CORE ───────────────────────────────────────────────────────────────
  class NoeticCore {
    constructor() {
      this.video = null;
      this.sr = null;
      this.hostEl = null;
      this.notes = [];
      this.isOpen = false;
      this.initialized = false;
      this.videoId = null;
      this._tsInterval = null;
    }

    async init() {
      if (window.location.pathname !== '/watch') return;
      this.video = await this._waitForVideo();
      if (!this.video) return;
      this.videoId = getVideoId();
      this._buildDOM();
      this.notes = await loadNotes(this.videoId);
      this._wireUI();
      this._bindHotkeys();
      this._startSync();
      this._renderList();
      this._syncTitle();
      this.initialized = true;
    }

    destroy() {
      this._stopSync();
      if (this.hostEl && this.hostEl.parentNode) this.hostEl.parentNode.removeChild(this.hostEl);
      if (hudEl && hudEl.parentNode) { hudEl.parentNode.removeChild(hudEl); hudEl = null; }
      this.initialized = false;
    }

    _waitForVideo(max = 30, ms = 500) {
      return new Promise(resolve => {
        let attempts = 0;
        const check = () => {
          const el = findVideoEl();
          if (el) return resolve(el);
          if (++attempts < max) setTimeout(check, ms);
          else resolve(null);
        };
        check();
      });
    }

    _buildDOM() {
      this.hostEl = document.createElement('div');
      this.hostEl.id = 'noetic-root';
      Object.assign(this.hostEl.style, { position:'fixed', top:'0', left:'0', width:'0', height:'0', zIndex:'2147483639', pointerEvents:'none' });
      document.body.appendChild(this.hostEl);

      this.sr = this.hostEl.attachShadow({ mode: 'closed' });

      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = CSS_URL;
      this.sr.appendChild(link);

      const wrap = document.createElement('div');
      wrap.innerHTML = buildSidebarHTML();
      this.sr.appendChild(wrap);

      this.sr.getElementById('noetic-sidebar').style.pointerEvents = 'all';
      this.sr.getElementById('noetic-trigger').style.pointerEvents = 'all';
    }

    _wireUI() {
      const sr = this.sr;
      sr.getElementById('noetic-trigger').addEventListener('click', () => this.open());
      sr.getElementById('noetic-close-btn').addEventListener('click', () => this.close());

      sr.querySelectorAll('.noetic-speed-btn').forEach(btn => {
        btn.addEventListener('click', () => this._setSpeed(parseFloat(btn.dataset.speed)));
      });

      const input = sr.getElementById('noetic-note-input');
      input.addEventListener('keydown', e => { if (e.ctrlKey && e.key === 'Enter') { e.preventDefault(); this._saveNote(); } });
      sr.getElementById('noetic-save-btn').addEventListener('click', () => this._saveNote());
      sr.getElementById('noetic-copy-btn').addEventListener('click', () => this._copyMD());
      sr.getElementById('noetic-download-btn').addEventListener('click', () => this._downloadMD());

      sr.getElementById('noetic-notes-list').addEventListener('click', e => {
        const pill = e.target.closest('.noetic-timestamp-pill');
        if (pill) { this.video.currentTime = parseFloat(pill.dataset.seconds); return; }
        const editBtn = e.target.closest('.noetic-icon-btn.edit');
        if (editBtn) { this._enterEdit(editBtn.closest('.noetic-note-card')); return; }
        const delBtn = e.target.closest('.noetic-icon-btn.delete');
        if (delBtn) { this._deleteNote(delBtn.closest('.noetic-note-card').dataset.noteId); }
      });
    }

    open() {
      this.isOpen = true;
      this.sr.getElementById('noetic-sidebar').classList.add('open');
      this.sr.getElementById('noetic-trigger').classList.add('hidden');
      this.hostEl.style.pointerEvents = 'all';
    }

    close() {
      this.isOpen = false;
      this.sr.getElementById('noetic-sidebar').classList.remove('open');
      const trigger = this.sr.getElementById('noetic-trigger');
      trigger.classList.remove('hidden');
      this.hostEl.style.pointerEvents = 'none';
      trigger.style.pointerEvents = 'all';
    }

    toggle() { this.isOpen ? this.close() : this.open(); }

    _setSpeed(speed) {
      const s = Math.min(SPEED_MAX, Math.max(SPEED_MIN, speed));
      this.video.playbackRate = s;
      const display = this.sr.getElementById('noetic-speed-display');
      if (display) display.textContent = `${s}×`;
      this.sr.querySelectorAll('.noetic-speed-btn').forEach(b => b.classList.toggle('active', parseFloat(b.dataset.speed) === s));
      showSpeedHUD(s);
    }

    _adjustSpeed(delta) {
      const next = Math.round((this.video.playbackRate + delta) * 100) / 100;
      this._setSpeed(next);
    }

    async _saveNote() {
      const input = this.sr.getElementById('noetic-note-input');
      const content = input.value.trim();
      if (!content) { showToast(this.sr, 'Write something first.', 'error'); input.focus(); return; }
      const ts = this.video.currentTime;
      await createNote(this.videoId, ts, content);
      this.notes = await loadNotes(this.videoId);
      input.value = '';
      this._renderList();
      showToast(this.sr, `Note saved at ${formatTimestamp(ts)}`, 'success');
    }

    _enterEdit(cardEl) {
      const note = this.notes.find(n => n.id === cardEl.dataset.noteId);
      if (!note) return;
      const body = cardEl.querySelector('.noetic-note-card-body');
      body.innerHTML = `
        <textarea class="noetic-note-edit-input">${note.content}</textarea>
        <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:8px">
          <button class="noetic-export-btn noetic-cancel-edit">Cancel</button>
          <button class="noetic-export-btn noetic-confirm-edit" style="color:hsl(263,80%,72%);border-color:hsl(263,50%,40%)">Save</button>
        </div>`;
      const ta = body.querySelector('.noetic-note-edit-input');
      ta.focus(); ta.selectionStart = ta.value.length;
      body.querySelector('.noetic-cancel-edit').addEventListener('click', () => this._renderList());
      body.querySelector('.noetic-confirm-edit').addEventListener('click', async () => {
        const val = ta.value.trim();
        if (!val) return;
        await updateNote(this.videoId, note.id, val);
        this.notes = await loadNotes(this.videoId);
        this._renderList();
        showToast(this.sr, 'Note updated.', 'success');
      });
    }

    async _deleteNote(noteId) {
      await deleteNote(this.videoId, noteId);
      this.notes = await loadNotes(this.videoId);
      this._renderList();
      showToast(this.sr, 'Note deleted.', 'success');
    }

    _renderList() {
      const list = this.sr.getElementById('noetic-notes-list');
      list.innerHTML = '';
      if (!this.notes.length) { list.appendChild(buildEmptyState()); }
      else { this.notes.forEach(n => list.appendChild(buildNoteCard(n))); }
      const countEl = this.sr.querySelector('#noetic-notes-count span');
      if (countEl) countEl.textContent = this.notes.length;
    }

    async _copyMD() {
      if (!this.notes.length) { showToast(this.sr, 'No notes to copy.', 'error'); return; }
      const md = await exportMarkdown(this.videoId, getVideoTitle(), getVideoUrl(this.videoId), s => buildTsUrl(this.videoId, s));
      try { await navigator.clipboard.writeText(md); showToast(this.sr, 'Copied as Markdown!', 'success'); }
      catch { showToast(this.sr, 'Copy failed — try Export instead.', 'error'); }
    }

    async _downloadMD() {
      if (!this.notes.length) { showToast(this.sr, 'No notes to export.', 'error'); return; }
      const md = await exportMarkdown(this.videoId, getVideoTitle(), getVideoUrl(this.videoId), s => buildTsUrl(this.videoId, s));
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([md], { type: 'text/markdown' })), download: `noetic-${this.videoId}.md` });
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      showToast(this.sr, 'Notes exported!', 'success');
    }

    _startSync() {
      this._tsInterval = setInterval(() => {
        if (!this.video) return;
        const badge = this.sr.getElementById('noetic-timestamp-value');
        if (badge) badge.textContent = formatTimestamp(this.video.currentTime);
        const speed = Math.round(this.video.playbackRate * 100) / 100;
        const display = this.sr.getElementById('noetic-speed-display');
        if (display) display.textContent = `${speed}×`;
        this.sr.querySelectorAll('.noetic-speed-btn').forEach(b => b.classList.toggle('active', parseFloat(b.dataset.speed) === speed));
      }, 500);
    }

    _stopSync() { if (this._tsInterval) { clearInterval(this._tsInterval); this._tsInterval = null; } }

    _syncTitle() {
      const update = () => {
        const el = this.sr.getElementById('noetic-video-title');
        if (el) { const t = getVideoTitle(); el.textContent = t; el.title = t; }
      };
      update(); setTimeout(update, 1500); setTimeout(update, 4000);
    }

    _bindHotkeys() {
      document.addEventListener('keydown', e => {
        if (e.altKey && e.key === 'n') {
          e.preventDefault();
          if (!this.isOpen) this.open();
          setTimeout(() => { const inp = this.sr.getElementById('noetic-note-input'); if (inp) inp.focus(); }, 50);
          return;
        }
        const tag = document.activeElement?.tagName?.toLowerCase();
        if ((tag === 'input' || tag === 'textarea' || document.activeElement?.isContentEditable) && !this.sr.contains(document.activeElement)) return;
        if (e.altKey && e.key === '[') { e.preventDefault(); this._adjustSpeed(-SPEED_STEP); }
        if (e.altKey && e.key === ']') { e.preventDefault(); this._adjustSpeed(+SPEED_STEP); }
      });
    }
  }

  // ── LIFECYCLE ──────────────────────────────────────────────────────────
  let noetic = null;
  let lastVideoId = null;

  function currentVideoId() {
    if (window.location.pathname !== '/watch') return null;
    return new URLSearchParams(window.location.search).get('v');
  }

  async function initNoetic() {
    const vid = currentVideoId();
    if (!vid) { if (noetic) { noetic.destroy(); noetic = null; lastVideoId = null; } return; }
    if (vid === lastVideoId && noetic?.initialized) return;
    if (noetic) { noetic.destroy(); noetic = null; }
    lastVideoId = vid;
    noetic = new NoeticCore();
    await noetic.init();
  }

  // Popup bridge
  document.addEventListener('noetic:open-sidebar', () => { if (noetic?.initialized) noetic.open(); });

  // YouTube SPA navigation
  document.addEventListener('yt-navigate-finish', () => setTimeout(initNoetic, 300));
  window.addEventListener('popstate', () => setTimeout(initNoetic, 300));

  let _lastHref = window.location.href;
  new MutationObserver(() => {
    if (window.location.href !== _lastHref) { _lastHref = window.location.href; setTimeout(initNoetic, 400); }
  }).observe(document.body, { childList: true, subtree: true });

  initNoetic();
})();
