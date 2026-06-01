// src/adapters/adapter.js — Base Video Adapter Contract
// All platform adapters MUST extend this class.
// Adding a new platform = create a new file, extend this class, implement all methods.

export class VideoAdapter {
  constructor(videoElement) {
    if (!videoElement) throw new Error('[Noetic Adapter] A valid video element is required.');
    this.video = videoElement;
  }

  /** @returns {number} Current playback time in seconds */
  getCurrentTime() {
    return this.video.currentTime;
  }

  /** @param {number} seconds - Seek to this position */
  seekTo(seconds) {
    this.video.currentTime = seconds;
  }

  /** @returns {boolean} True if video is currently playing */
  isPlaying() {
    return !this.video.paused && !this.video.ended;
  }

  togglePlay() {
    if (this.isPlaying()) {
      this.video.pause();
    } else {
      this.video.play();
    }
  }

  /** @returns {number} Current playback speed multiplier */
  getPlaybackSpeed() {
    return this.video.playbackRate;
  }

  /** @param {number} speed - Set playback speed (clamped 0.25x–4x) */
  setPlaybackSpeed(speed) {
    const clamped = Math.min(4, Math.max(0.25, speed));
    this.video.playbackRate = clamped;
    return clamped;
  }

  /** @returns {number} Video duration in seconds */
  getDuration() {
    return this.video.duration || 0;
  }

  /** @returns {string} Human-readable title for this video */
  getVideoTitle() {
    throw new Error('[Noetic Adapter] getVideoTitle() must be implemented by subclass.');
  }

  /** @returns {string} Unique video identifier */
  getVideoId() {
    throw new Error('[Noetic Adapter] getVideoId() must be implemented by subclass.');
  }

  /** @returns {string} Full canonical URL for this video */
  getVideoUrl() {
    throw new Error('[Noetic Adapter] getVideoUrl() must be implemented by subclass.');
  }

  /**
   * Build a direct timestamp URL to jump to a specific second.
   * @param {number} seconds
   * @returns {string}
   */
  buildTimestampUrl(seconds) {
    throw new Error('[Noetic Adapter] buildTimestampUrl() must be implemented by subclass.');
  }

  /** @returns {boolean} True if this adapter can handle the current page */
  static canHandle() {
    throw new Error('[Noetic Adapter] static canHandle() must be implemented by subclass.');
  }
}
