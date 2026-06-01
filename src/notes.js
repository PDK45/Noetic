// src/notes.js — Noetic Notes Storage Engine
// Manages all CRUD operations for notes using chrome.storage.local.
// Notes are keyed per video ID for isolated, fast retrieval.

const STORAGE_PREFIX = 'noetic_notes_';

/**
 * Generate a unique ID for a note.
 * @returns {string}
 */
function generateId() {
  return `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Get the storage key for a given video.
 * @param {string} videoId
 * @returns {string}
 */
function storageKey(videoId) {
  return `${STORAGE_PREFIX}${videoId}`;
}

/**
 * Load all notes for a specific video from chrome.storage.local.
 * @param {string} videoId
 * @returns {Promise<Array>}
 */
export async function loadNotes(videoId) {
  return new Promise((resolve) => {
    chrome.storage.local.get([storageKey(videoId)], (result) => {
      const notes = result[storageKey(videoId)];
      resolve(Array.isArray(notes) ? notes : []);
    });
  });
}

/**
 * Save the full notes array for a video to chrome.storage.local.
 * @param {string} videoId
 * @param {Array} notes
 * @returns {Promise<void>}
 */
export async function saveNotes(videoId, notes) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [storageKey(videoId)]: notes }, resolve);
  });
}

/**
 * Create a new note and persist it.
 * @param {string} videoId
 * @param {number} timestamp - Time in seconds
 * @param {string} content - Markdown content
 * @returns {Promise<Object>} - The created note object
 */
export async function createNote(videoId, timestamp, content = '') {
  const notes = await loadNotes(videoId);
  const newNote = {
    id: generateId(),
    timestamp: Math.floor(timestamp * 10) / 10, // Round to 1 decimal
    content: content.trim(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  // Insert sorted by timestamp
  notes.push(newNote);
  notes.sort((a, b) => a.timestamp - b.timestamp);
  await saveNotes(videoId, notes);
  return newNote;
}

/**
 * Update an existing note's content.
 * @param {string} videoId
 * @param {string} noteId
 * @param {string} newContent
 * @returns {Promise<void>}
 */
export async function updateNote(videoId, noteId, newContent) {
  const notes = await loadNotes(videoId);
  const idx = notes.findIndex((n) => n.id === noteId);
  if (idx !== -1) {
    notes[idx].content = newContent.trim();
    notes[idx].updatedAt = Date.now();
    await saveNotes(videoId, notes);
  }
}

/**
 * Delete a note by ID.
 * @param {string} videoId
 * @param {string} noteId
 * @returns {Promise<void>}
 */
export async function deleteNote(videoId, noteId) {
  const notes = await loadNotes(videoId);
  const filtered = notes.filter((n) => n.id !== noteId);
  await saveNotes(videoId, filtered);
}

/**
 * Get a list of all video IDs that have saved notes.
 * @returns {Promise<string[]>}
 */
export async function getAllVideoIds() {
  return new Promise((resolve) => {
    chrome.storage.local.get(null, (items) => {
      const ids = Object.keys(items)
        .filter((key) => key.startsWith(STORAGE_PREFIX))
        .map((key) => key.replace(STORAGE_PREFIX, ''));
      resolve(ids);
    });
  });
}

/**
 * Format seconds into a human-readable timestamp string (HH:MM:SS or MM:SS).
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatTimestamp(totalSeconds) {
  const s = Math.floor(totalSeconds);
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

/**
 * Export all notes for a video as a formatted Markdown string.
 * @param {string} videoId
 * @param {string} videoTitle
 * @param {string} videoUrl
 * @param {Function} buildTimestampUrl - Adapter method to build timestamp URLs
 * @returns {Promise<string>}
 */
export async function exportToMarkdown(videoId, videoTitle, videoUrl, buildTimestampUrl) {
  const notes = await loadNotes(videoId);
  if (notes.length === 0) return '';

  const date = new Date().toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  });

  const header = `# 📝 Notes: ${videoTitle}\n\n> **Source:** [${videoUrl}](${videoUrl})\n> **Exported:** ${date}\n> **Total Notes:** ${notes.length}\n\n---\n\n`;

  const noteLines = notes.map((note) => {
    const ts = formatTimestamp(note.timestamp);
    const url = buildTimestampUrl(note.timestamp);
    const content = note.content || '_(empty note)_';
    return `### ⏱️ [${ts}](${url})\n\n${content}\n`;
  });

  return header + noteLines.join('\n---\n\n');
}
