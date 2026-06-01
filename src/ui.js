// src/ui.js — Noetic Sidebar UI Generator
// Builds and manages the glassmorphism sidebar inside a Shadow DOM.
// All DOM mutations go through this module.

import { formatTimestamp } from './notes.js';

// ── SVG Icon Library (inline, no external dependency) ──────────────────────
const Icons = {
  logo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 2L2 7l10 5 10-5-10-5z"/>
    <path d="M2 17l10 5 10-5"/>
    <path d="M2 12l10 5 10-5"/>
  </svg>`,

  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <polyline points="12 6 12 12 16 14"/>
  </svg>`,

  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>`,

  save: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>`,

  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" y1="15" x2="12" y2="3"/>
  </svg>`,

  copy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>`,

  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
  </svg>`,

  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6l-1 14H6L5 6"/>
    <path d="M10 11v6"/>
    <path d="M14 11v6"/>
    <path d="M9 6V4h6v2"/>
  </svg>`,

  bookmark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
  </svg>`,

  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>`,

  alert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" y1="8" x2="12" y2="12"/>
    <line x1="12" y1="16" x2="12.01" y2="16"/>
  </svg>`,

  zap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
  </svg>`,
};

// ── Render basic inline Markdown ──────────────────────────────────────────
function renderMarkdown(text) {
  // Escape HTML first
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Code blocks (```...```)
  html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
  // Inline code (`...`)
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Bold (**...**)
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  // Italic (*...*)
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  // Newlines → <br>
  html = html.replace(/\n/g, '<br>');

  return html;
}

// ── Main UI Builder ────────────────────────────────────────────────────────
export function buildSidebarHTML() {
  return `
    <!-- Trigger Button -->
    <button id="noetic-trigger" title="Open Noetic (Alt+N)">
      ${Icons.bookmark}
    </button>

    <!-- Sidebar Panel -->
    <div id="noetic-sidebar" role="complementary" aria-label="Noetic Notes Panel">

      <!-- Header -->
      <div id="noetic-header">
        <div id="noetic-logo">
          ${Icons.logo}
          <span id="noetic-logo-text">Noetic</span>
        </div>
        <span id="noetic-video-title" title="">Loading...</span>
        <button id="noetic-close-btn" title="Close sidebar" aria-label="Close Noetic">
          ${Icons.close}
        </button>
      </div>

      <!-- Speed Controls -->
      <div id="noetic-speed-bar">
        <span class="noetic-speed-label">${Icons.zap.replace('width="22"', 'width="11"').replace('height="22"', 'height="11"')} Speed</span>
        <button class="noetic-speed-btn" data-speed="0.75">0.75×</button>
        <button class="noetic-speed-btn" data-speed="1">1×</button>
        <button class="noetic-speed-btn" data-speed="1.25">1.25×</button>
        <button class="noetic-speed-btn" data-speed="1.5">1.5×</button>
        <button class="noetic-speed-btn" data-speed="2">2×</button>
        <div id="noetic-speed-display">1×</div>
      </div>

      <!-- Note Composer -->
      <div id="noetic-composer">
        <div id="noetic-composer-header">
          <span id="noetic-composer-label">New Note</span>
          <button id="noetic-timestamp-badge" title="Click to seek to this time">
            ${Icons.clock}
            <span id="noetic-timestamp-value">00:00</span>
          </button>
        </div>
        <textarea
          id="noetic-note-input"
          placeholder="Type your note... (Markdown supported: **bold**, *italic*, \`code\`)"
          aria-label="Note content"
          spellcheck="true"
        ></textarea>
        <div id="noetic-composer-actions">
          <span id="noetic-composer-hint">Press <kbd>Alt</kbd>+<kbd>N</kbd> to focus • <kbd>Ctrl</kbd>+<kbd>Enter</kbd> to save</span>
          <button id="noetic-save-btn" title="Save note (Ctrl+Enter)">
            ${Icons.save}
            Save
          </button>
        </div>
      </div>

      <!-- Notes List -->
      <div id="noetic-notes-section">
        <div id="noetic-notes-header">
          <span id="noetic-notes-count">Notes: <span>0</span></span>
          <div style="display:flex;gap:6px;">
            <button class="noetic-export-btn" id="noetic-copy-btn" title="Copy notes as Markdown">
              ${Icons.copy}
              Copy MD
            </button>
            <button class="noetic-export-btn" id="noetic-download-btn" title="Download notes as .md file">
              ${Icons.download}
              Export
            </button>
          </div>
        </div>
        <div id="noetic-notes-list" role="list" aria-label="Saved notes">
          <!-- Notes rendered here dynamically -->
        </div>
      </div>

    </div>

    <!-- Toast Notification -->
    <div id="noetic-toast" role="status" aria-live="polite">
      <span id="noetic-toast-icon"></span>
      <span id="noetic-toast-msg"></span>
    </div>
  `;
}

// ── Note Card Builder ──────────────────────────────────────────────────────
export function buildNoteCard(note, adapter) {
  const ts = formatTimestamp(note.timestamp);
  const el = document.createElement('div');
  el.className = 'noetic-note-card';
  el.dataset.noteId = note.id;
  el.setAttribute('role', 'listitem');

  el.innerHTML = `
    <div class="noetic-note-card-header">
      <button class="noetic-timestamp-pill" data-seconds="${note.timestamp}" title="Jump to ${ts}">
        ${Icons.clock}
        ${ts}
      </button>
      <div class="noetic-note-card-actions">
        <button class="noetic-icon-btn edit" title="Edit note" aria-label="Edit note at ${ts}">
          ${Icons.edit}
        </button>
        <button class="noetic-icon-btn delete" title="Delete note" aria-label="Delete note at ${ts}">
          ${Icons.trash}
        </button>
      </div>
    </div>
    <div class="noetic-note-card-body">
      <div class="noetic-note-content">${renderMarkdown(note.content || '')}</div>
    </div>
  `;

  return el;
}

// ── Empty State Builder ────────────────────────────────────────────────────
export function buildEmptyState() {
  const el = document.createElement('div');
  el.id = 'noetic-empty-state';
  el.innerHTML = `
    ${Icons.bookmark}
    <p>
      <strong>No notes yet</strong>
      Press <strong>Alt + N</strong> or click "Save" to capture your first timestamped insight from this video.
    </p>
  `;
  return el;
}

// ── Toast Helper ──────────────────────────────────────────────────────────
let toastTimer = null;

export function showToast(shadowRoot, message, type = 'success') {
  const toast = shadowRoot.getElementById('noetic-toast');
  const toastIcon = shadowRoot.getElementById('noetic-toast-icon');
  const toastMsg = shadowRoot.getElementById('noetic-toast-msg');

  if (!toast) return;

  toastIcon.innerHTML = type === 'success' ? Icons.check : Icons.alert;
  toastMsg.textContent = message;
  toast.className = `show ${type}`;

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.className = '';
  }, 2800);
}

// ── Speed HUD (injected on the real page, not shadow DOM) ─────────────────
let hudTimer = null;
let hudEl = null;

export function showSpeedHUD(speed) {
  // Create HUD element on the main page if it doesn't exist
  if (!hudEl) {
    hudEl = document.createElement('div');
    hudEl.id = 'noetic-speed-hud';
    hudEl.style.cssText = `
      position: fixed;
      left: 50%;
      top: 30%;
      transform: translate(-50%, -50%);
      z-index: 2147483643;
      background: rgba(15, 23, 42, 0.88);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid rgba(139, 92, 246, 0.4);
      border-radius: 12px;
      padding: 12px 24px;
      font-family: 'JetBrains Mono', 'Fira Code', monospace;
      font-size: 22px;
      font-weight: 800;
      color: hsl(263, 80%, 72%);
      text-shadow: 0 0 20px hsla(263, 80%, 65%, 0.5);
      box-shadow: 0 8px 40px rgba(0,0,0,0.6), 0 0 20px hsla(263, 80%, 65%, 0.15);
      pointer-events: none;
      opacity: 0;
      transition: opacity 180ms ease;
      user-select: none;
      letter-spacing: 0.02em;
    `;
    document.body.appendChild(hudEl);
  }

  hudEl.textContent = `${speed}×`;
  hudEl.style.opacity = '1';

  if (hudTimer) clearTimeout(hudTimer);
  hudTimer = setTimeout(() => {
    if (hudEl) hudEl.style.opacity = '0';
  }, 900);
}

// ── Speed Display Sync ─────────────────────────────────────────────────────
export function updateSpeedDisplay(shadowRoot, speed) {
  const display = shadowRoot.getElementById('noetic-speed-display');
  if (!display) return;
  display.textContent = `${speed}×`;

  // Update active state on preset buttons
  const btns = shadowRoot.querySelectorAll('.noetic-speed-btn');
  btns.forEach((btn) => {
    btn.classList.toggle('active', parseFloat(btn.dataset.speed) === speed);
  });
}

// ── Timestamp Badge Sync ───────────────────────────────────────────────────
export function updateTimestampBadge(shadowRoot, seconds) {
  const badge = shadowRoot.getElementById('noetic-timestamp-value');
  if (badge) badge.textContent = formatTimestamp(seconds);
}

// ── Notes Count Update ─────────────────────────────────────────────────────
export function updateNotesCount(shadowRoot, count) {
  const el = shadowRoot.querySelector('#noetic-notes-count span');
  if (el) el.textContent = count;
}
