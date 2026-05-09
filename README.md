# Meeting Finder

A Chrome and Firefox extension (Manifest V3) that lets you jump to any open meeting tab instantly — from any window, with a single click or keyboard shortcut.

[![Chrome Web Store](https://img.shields.io/chrome-web-store/v/doeckfcnldhodjlhinkacehgaekfdfnb?label=Chrome%20Web%20Store)](https://chromewebstore.google.com/detail/meeting-finder/doeckfcnldhodjlhinkacehgaekfdfnb)

## Features

### Jump to Meeting
Click the extension icon or press **Alt+Shift+M** to instantly focus your meeting tab — even if it's buried in another window. The badge flashes ✓ on success or ? when no meeting tab is found.

### Pin Tabs
During a meeting, pin any tab (shared docs, notes, dashboards) so it appears in the popup for one-click access. Pinned tabs are tracked per session and auto-removed when closed. The badge shows a count of currently pinned tabs.

### End Meeting
Click **End Meeting** to close all unpinned meeting tabs in one shot. A confirmation panel lists the tabs that will be closed, with the option to skip closing and just clear pins.

### Custom URL Patterns
The options page lets you define which URLs count as "meeting" tabs. Patterns can be plain substrings or full regular expressions (`/pattern/`). Reorder patterns by priority using the ▲ ▼ buttons.

Default patterns:
- `meet.google.com/[a-z]{3}-[a-z]{4}-[a-z]{3}` — Google Meet
- `meet.sangoma.com/\d+` — Sangoma Meet

### Context Menu
Right-click any page and choose **📌 Toggle Meeting Pin** to pin or unpin it without opening the popup.

## Installation

**Chrome**: [Install from the Chrome Web Store](https://chromewebstore.google.com/detail/meeting-finder/doeckfcnldhodjlhinkacehgaekfdfnb)

**Firefox**: Load as a temporary extension via `about:debugging` → This Firefox → Load Temporary Add-on, or install from the zip.

**Manual (Chrome)**:
1. Clone this repo
2. Open `chrome://extensions`
3. Enable **Developer mode**
4. Click **Load unpacked** and select the repo folder

## Keyboard Shortcut

| Shortcut | Action |
|---|---|
| `Alt+Shift+M` | Jump directly to meeting tab (bypasses popup) |

You can change the shortcut at `chrome://extensions/shortcuts`.

## Options

Open the options page from the extension menu to manage URL patterns:
- Add a plain substring (e.g. `zoom.us/j/`)
- Add a regex by wrapping it in slashes (e.g. `/meet\.example\.com\/room\/\d+/`)
- Reorder patterns — the first match wins

## Permissions

| Permission | Reason |
|---|---|
| `tabs` | Query and focus tabs across all windows |
| `storage` | Persist URL patterns (sync) and pinned tab IDs (session) |
| `contextMenus` | Add the right-click "Toggle Meeting Pin" item |

## License

MIT
