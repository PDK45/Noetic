# Noetic — YouTube Learning Companion

> Turn any YouTube video into a searchable, timestamped knowledge base.

Noetic is a premium Chrome Extension that injects a beautiful glassmorphism notes panel into YouTube — letting you capture ideas the moment they happen, organized by timestamp, exportable to Markdown.

---

## Features (v1.0)

- **Timestamped Notes** — Press `Alt + N` to capture a note at the exact current second of the video.
- **Click-to-Seek** — Click any timestamp pill on a note to jump the video back to that exact moment.
- **Markdown Support** — Write notes with `**bold**`, `*italic*`, and `` `inline code` `` formatting.
- **Autosave** — All notes save instantly to local Chrome storage. No account needed.
- **Speed Controls** — Quick presets (0.75×, 1×, 1.25×, 1.5×, 2×) plus `Alt+[` and `Alt+]` fine adjustment with a beautiful HUD overlay.
- **Markdown Export** — Download your notes as a `.md` file or copy to clipboard with one click.
- **Premium UI** — Glassmorphism sidebar, micro-animations, Shadow DOM encapsulation (never breaks YouTube's CSS).

---

## Installation (Developer Mode)

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer Mode** (toggle in the top right)
3. Click **Load Unpacked**
4. Select this folder: `noetic-extension/`
5. Navigate to any YouTube video and the Noetic trigger button will appear on the right edge of the screen.

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Alt + N` | Toggle notes panel & focus composer |
| `Ctrl + Enter` | Save current note |
| `Alt + ]` | Speed up (+0.25×) |
| `Alt + [` | Slow down (−0.25×) |

---

## Project Structure

```
noetic-extension/
 ├── manifest.json              # Manifest V3 configuration
 ├── background.js              # Service Worker
 ├── content.js                 # Injected into YouTube pages
 ├── icons/                     # Extension icons (16/32/48/128px)
 ├── popup/
 │   ├── popup.html             # Toolbar popup UI
 │   ├── popup.css              # Popup styles
 │   └── popup.js               # Popup logic
 └── src/
     ├── core.js                # Main extension engine
     ├── notes.js               # Storage & export logic
     ├── ui.js                  # Shadow DOM UI builder
     ├── adapters/
     │   ├── adapter.js         # Base VideoAdapter class
     │   └── youtube.js         # YouTube implementation
     └── styles/
         └── sidebar.css        # Glassmorphism sidebar styles
```

---

## Roadmap

- [x] v1.0 — YouTube timestamped notes + speed control + Markdown export
- [ ] v1.1 — Generic HTML5 video player support
- [ ] v1.2 — Transcript search & quote-to-note
- [ ] v1.3 — Vimeo & Loom adapters
- [ ] v2.0 — Notion sync & cloud backup

---

**Built with:** Vanilla JS · Manifest V3 · Shadow DOM · `chrome.storage.local`
