# 🔥 Fresh Files — Obsidian Plugin

Automatically highlights recently modified files in your vault and **bubbles the indicator up to every parent folder**, so you can instantly see where new activity is without scanning dates.

---

## Features

| Feature | Description |
|---|---|
| 🟠 **Colored filenames** | Fresh files get a distinct text color |
| 🟡 **Folder bubble-up** | If a file is fresh, all ancestor folders are highlighted too |
| 📍 **Left-border stripe** | Subtle vertical stripe on the left edge of fresh items |
| 🔵 **Dot badge** | A small dot prepended to fresh file/folder names |
| ⏱ **Configurable window** | Choose how many hours back counts as "fresh" (default: 24h) |
| 🎨 **Custom colors** | Pick your own colors for files, folders, and stripes |
| 🔄 **Auto-refresh** | Updates on every file save, plus every 5 minutes |

---

## How It Works

```
MyVault/
├── 📁 Projects/          ← 🟡 highlighted (contains fresh file below)
│   ├── 📁 Work/          ← 🟡 highlighted (contains fresh file below)
│   │   ├── 📄 meeting.md  ← 🔥 FRESH (modified 2h ago)
│   │   └── 📄 old-note.md
│   └── 📄 index.md
└── 📁 Archive/           ← no highlight
    └── 📄 old.md
```

The plugin watches every file's `mtime` (modification time). Any file modified within your freshness window gets highlighted. Then it walks up the folder tree and marks every parent folder too — so even if a folder is collapsed, you can see activity inside it.

---

## Installation

### Manual (recommended while in development)

1. Build the plugin (see **Build** below), or download `main.js`, `styles.css`, `manifest.json` from the Releases page.
2. Create a folder: `<your-vault>/.obsidian/plugins/fresh-files/`
3. Copy `main.js`, `styles.css`, and `manifest.json` into that folder.
4. In Obsidian → Settings → Community Plugins → enable **Fresh Files**.

### Via BRAT (beta testing)

1. Install [BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin.
2. In BRAT settings, add this repo's URL.

---

## Build

```bash
# Install dependencies
npm install

# Development (watch mode, auto-recompiles on save)
npm run dev

# Production build
npm run build
```

Then copy `main.js`, `styles.css`, `manifest.json` into your vault's plugin folder.

---

## Settings

All settings are in **Settings → Fresh Files**:

| Setting | Default | Description |
|---|---|---|
| Freshness window | `24` hours | Files modified within this window are fresh |
| Fresh file color | `#f0a500` | Color applied to fresh filenames |
| Fresh folder color | `#e05c00` | Color applied to parent folders with fresh content |
| Show left stripe | `on` | Vertical stripe on the left edge |
| Stripe color | `#f0a500` | Color of the stripe |
| Show dot badge | `on` | Small dot before fresh item names |

---

## Ribbon & Commands

- **Ribbon icon** (flame 🔥): Manually triggers a freshness refresh
- **Command palette**: `Fresh Files: Refresh fresh file highlights`

---

## Customization via CSS Snippet

You can override any styles in Obsidian's CSS snippets folder:

```css
/* Example: use a green color scheme */
body {
  --fresh-file-color: #00b894;
  --fresh-folder-color: #00cec9;
  --fresh-stripe-color: #00b894;
  --fresh-stripe-width: 4px;   /* thicker stripe */
  --fresh-dot-size: 9px;        /* bigger dot */
}
```

---

## Roadmap

- [ ] Per-folder freshness window overrides
- [ ] "Mark as read" — manually clear freshness on a file
- [ ] Mobile support improvements
- [ ] Freshness age tiers (e.g. <1h = red, <6h = orange, <24h = yellow)

---

## License

MIT
