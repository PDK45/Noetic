// popup/popup.js — Noetic Popup Logic

const STORAGE_PREFIX = 'noetic_notes_';

// ── Helpers ─────────────────────────────────────────────────────────────────
function formatTimestamp(totalSeconds) {
  const s = Math.floor(totalSeconds);
  const hours   = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

function exportToMarkdown(videoId, notes) {
  if (!notes.length) return '';
  const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const header = `# 📝 Noetic Notes\n\n> **Source:** [${videoUrl}](${videoUrl})\n> **Exported:** ${date}\n> **Total Notes:** ${notes.length}\n\n---\n\n`;
  const lines = notes.map((n) => {
    const ts  = formatTimestamp(n.timestamp);
    const url = `${videoUrl}&t=${Math.floor(n.timestamp)}s`;
    return `### ⏱️ [${ts}](${url})\n\n${n.content || '_(empty)_'}\n`;
  });
  return header + lines.join('\n---\n\n');
}

// ── DOM refs ────────────────────────────────────────────────────────────────
const statusCard  = document.getElementById('popup-status-card');
const statusDot   = document.getElementById('popup-status-dot');
const statusTitle = document.getElementById('popup-status-title');
const statusSub   = document.getElementById('popup-status-sub');
const statVideos  = document.getElementById('stat-videos');
const statNotes   = document.getElementById('stat-notes');
const statCurrent = document.getElementById('stat-current');
const btnOpen     = document.getElementById('btn-open-sidebar');
const btnExport   = document.getElementById('btn-export-all');
const versionEl   = document.getElementById('popup-version');

// ── Version ─────────────────────────────────────────────────────────────────
versionEl.textContent = `v${chrome.runtime.getManifest().version}`;

// ── Load all notes stats from storage ───────────────────────────────────────
async function loadStats() {
  return new Promise((resolve) => {
    chrome.storage.local.get(null, (items) => {
      let totalNotes = 0;
      let videoCount = 0;
      Object.keys(items).forEach((key) => {
        if (key.startsWith(STORAGE_PREFIX)) {
          videoCount++;
          if (Array.isArray(items[key])) totalNotes += items[key].length;
        }
      });
      resolve({ totalNotes, videoCount, items });
    });
  });
}

// ── Get active YouTube tab ───────────────────────────────────────────────────
async function getActiveYouTubeTab() {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (tab && tab.url && tab.url.includes('youtube.com/watch')) {
        resolve(tab);
      } else {
        resolve(null);
      }
    });
  });
}

// ── Main Init ────────────────────────────────────────────────────────────────
async function init() {
  const [{ totalNotes, videoCount, items }, activeTab] = await Promise.all([
    loadStats(),
    getActiveYouTubeTab(),
  ]);

  // Update global stats
  statVideos.textContent = videoCount || '0';
  statNotes.textContent  = totalNotes || '0';

  if (activeTab) {
    // Active YouTube video detected
    const params    = new URL(activeTab.url).searchParams;
    const videoId   = params.get('v');
    const videoNotes = videoId ? (items[`${STORAGE_PREFIX}${videoId}`] || []) : [];

    statusDot.classList.add('active');
    statusCard.classList.add('active');
    statusTitle.textContent = activeTab.title?.replace(' - YouTube', '') || 'YouTube Video';
    statusSub.textContent   = `${videoNotes.length} note${videoNotes.length !== 1 ? 's' : ''} saved for this video`;
    statCurrent.textContent = videoNotes.length;

    // Open sidebar button
    btnOpen.addEventListener('click', () => {
      chrome.scripting.executeScript({
        target: { tabId: activeTab.id },
        func: () => {
          // Signal the content script to open the sidebar
          document.dispatchEvent(new CustomEvent('noetic:open-sidebar'));
        },
      });
      window.close();
    });

    // Export current notes button
    btnExport.addEventListener('click', () => {
      if (!videoNotes.length) return;
      const md   = exportToMarkdown(videoId, videoNotes);
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `noetic-${videoId}.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });

    if (!videoNotes.length) {
      btnExport.disabled = true;
    }
  } else {
    // Not on YouTube watch page
    statusTitle.textContent = 'Not on YouTube';
    statusSub.textContent   = 'Navigate to a YouTube video to use Noetic';
    statCurrent.textContent = '—';
    btnOpen.disabled   = true;
    btnExport.disabled = true;
  }
}

init();
