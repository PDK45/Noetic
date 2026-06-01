// background.js — Noetic Service Worker
// Minimal MVP: handles install lifecycle and future API communication

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('[Noetic] Extension installed. Welcome to a smarter way to learn!');
  } else if (details.reason === 'update') {
    console.log(`[Noetic] Extension updated to version ${chrome.runtime.getManifest().version}`);
  }
});

// Message router for future adapter-based platform communication
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'NOETIC_PING') {
    sendResponse({ status: 'ok', version: chrome.runtime.getManifest().version });
  }
  return true; // Keep channel open for async responses
});
