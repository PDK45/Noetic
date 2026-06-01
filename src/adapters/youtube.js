// src/adapters/youtube.js — YouTube Platform Adapter
// Implements the VideoAdapter contract for YouTube's specific DOM and URL structure.

import { VideoAdapter } from './adapter.js';

export class YouTubeAdapter extends VideoAdapter {

  constructor(videoElement) {
    super(videoElement);
  }

  /**
   * Check if the current page is a YouTube watch page.
   * @returns {boolean}
   */
  static canHandle() {
    return window.location.hostname === 'www.youtube.com' &&
           window.location.pathname === '/watch';
  }

  /**
   * Extract the YouTube video ID from the URL query param `v=`.
   * @returns {string}
   */
  getVideoId() {
    const params = new URLSearchParams(window.location.search);
    return params.get('v') || 'unknown';
  }

  /**
   * Get the video title from YouTube's page DOM.
   * Falls back gracefully if not available yet.
   * @returns {string}
   */
  getVideoTitle() {
    // Primary: The h1 title visible on the watch page
    const titleEl = document.querySelector('h1.ytd-watch-metadata yt-formatted-string') ||
                    document.querySelector('h1.title.ytd-video-primary-info-renderer') ||
                    document.querySelector('#title h1 yt-formatted-string') ||
                    document.querySelector('ytd-watch-metadata h1');
    if (titleEl && titleEl.textContent.trim()) {
      return titleEl.textContent.trim();
    }
    // Fallback: document title (format: "Video Title - YouTube")
    const docTitle = document.title;
    return docTitle.replace(/ - YouTube$/, '').trim() || 'YouTube Video';
  }

  /**
   * Get the canonical URL for the current video.
   * @returns {string}
   */
  getVideoUrl() {
    return `https://www.youtube.com/watch?v=${this.getVideoId()}`;
  }

  /**
   * Build a YouTube timestamp URL that jumps directly to a second.
   * @param {number} seconds
   * @returns {string}
   */
  buildTimestampUrl(seconds) {
    const t = Math.floor(seconds);
    return `https://www.youtube.com/watch?v=${this.getVideoId()}&t=${t}s`;
  }

  /**
   * Find the YouTube video element on the page.
   * YouTube injects a single `.video-stream` element inside its player.
   * @returns {HTMLVideoElement|null}
   */
  static findVideoElement() {
    return document.querySelector('video.video-stream.html5-main-video') ||
           document.querySelector('video.html5-main-video') ||
           document.querySelector('#movie_player video') ||
           document.querySelector('video');
  }
}
