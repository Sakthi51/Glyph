# Glyph

> Replace any website's font with the macOS system font. Preserves code blocks, icon fonts, and page layout.

![Before and After](screenshots/Project%20screenshot.png)

---

## What it does

Glyph injects the native macOS system font (`-apple-system, BlinkMacSystemFont`) into every website you visit. Text looks sharper and more native — like it belongs on your Mac.

It is smart about what it skips:
- Code blocks and monospace fonts stay untouched
- Icon fonts (Font Awesome, Material Icons, etc.) are preserved
- You can toggle it per-site or globally

---

## Before / After

| Before | After |
|---|---|
| ![Before Medium](screenshots/Before%20medium.png) | ![After Medium](screenshots/After%20medium.png) |
| ![Before YouTube](screenshots/Before%20yt.png) | ![After YouTube](screenshots/After%20yt.png) |
| ![Before GFG](screenshots/Before%20GFG.png) | ![After GFG](screenshots/After%20GFG.png) |

---

## Install

1. Download or clone this repo
2. Open Chrome → `chrome://extensions`
3. Enable **Developer mode** (top right)
4. Click **Load unpacked** → select the `glyph-chrome` folder

---

## Files

| File | Purpose |
|---|---|
| `manifest.json` | Extension config (Chrome MV2) |
| `content.js` | Font injection into pages |
| `background.js` | Per-site toggle state |
| `popup.html/js` | Toolbar popup UI |
| `options.html/js` | Settings page |

---

## Version

**v1.1.0** — Chrome extension (Manifest V2)

A Firefox version is also available separately.

---

*Built by [Sakthi51](https://github.com/Sakthi51)*
