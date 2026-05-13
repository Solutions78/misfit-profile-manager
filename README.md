<p align="center">
  <img src="assets/icon.png" width="120" alt="Misfit Profile Manager logo" />
</p>

<h1 align="center">Misfit Profile Manager</h1>

<p align="center">
  A desktop app for viewing, organizing, and editing your shell profile aliases and shortcuts — without ever touching a text editor.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-blue?style=flat-square" />
  <img src="https://img.shields.io/badge/built%20with-Electron-47848F?style=flat-square&logo=electron" />
  <img src="https://img.shields.io/badge/license-DBAJ-purple?style=flat-square" />
  <img src="https://img.shields.io/badge/by-Modular%20Misfits-1a1a2e?style=flat-square" />
</p>

---

## What It Does

If you've ever typed `alias` in your terminal and been greeted by a wall of text you can't remember writing — this app is for you.

Misfit Profile Manager reads your shell profile (`~/.zshrc` on macOS/Linux, PowerShell profile on Windows), parses every `### Section` heading into a navigable tab, and presents all your aliases, exports, options, and functions in a clean, readable table. You can add new aliases through a guided form and delete ones you no longer need — all without opening a text editor or reloading your terminal manually.

---

## Features

- **Tab-based navigation** — every `### Section` heading in your shell profile becomes a tab
- **Two tab layout modes** — toggle between single-row horizontal scroll and multi-row wrap (up to 4 rows), remembered across sessions
- **Color-coded entry types** — aliases, exports, setopts, functions, and raw lines each get their own badge color
- **Add Alias** — a modal form with shortcut + command fields, section picker, live preview of the exact line that will be written, and inline validation
- **Add Section** — create a new `### Heading` block directly from the UI; the app jumps to the new tab automatically
- **Delete Alias** — trash icon appears on hover for alias rows; a confirmation modal shows the exact line before removal
- **Live reload** — after every write operation the profile is sourced in a background shell and the UI refreshes instantly
- **Cross-platform** — reads `~/.zshrc` on macOS/Linux; targets the PowerShell profile on Windows and writes aliases in native PS syntax

---

## Platforms

| Platform | Profile file | Installer format |
|----------|-------------|-----------------|
| macOS | `~/.zshrc` | `.zip` (drag to Applications) |
| Windows | `Documents\WindowsPowerShell\Microsoft.PowerShell_profile.ps1` | `.exe` (Squirrel) · `.msi` (WiX) |
| Linux | `~/.zshrc` | `.deb` · `.rpm` |

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- npm 9 or later

### Run in development

```bash
git clone https://github.com/Solutions78/misfit-profile-manager.git
cd misfit-profile-manager
npm install
npm start
```

The app launches immediately. Any changes to source files are picked up by the webpack dev server — no manual restart needed.

### Build a distributable

```bash
npm run make
```

Output lands in `out/make/`. On macOS this produces a `.zip`; on Windows it produces a Squirrel `.exe` and a WiX `.msi`; on Linux a `.deb` and `.rpm`.

---

## How Your Profile Is Parsed

The app looks for lines matching `### Heading` to define tab sections, then parses each non-blank, non-comment line beneath them:

| Pattern | Displayed as |
|---------|-------------|
| `alias foo='bar'` | **alias** badge — shortcut + command |
| `Set-Alias -Name foo -Value bar` | **alias** badge (Windows) |
| `function foo { ... }` | **alias** badge (Windows PS wrapper) |
| `export VAR=value` | **export** badge — key + value |
| `$env:VAR = 'value'` | **export** badge (Windows) |
| `setopt ...` | **setopt** badge — options string |
| `foo() {` / `foo {` | **fn** badge — function opener |
| anything else | **raw** badge — shown verbatim |

Sections that contain no parseable lines show an "No entries in this section" placeholder. Lines outside any `### Section` block are ignored by the UI but are never modified.

---

## Adding an Alias

1. Click **+ Add Alias** in the top-right toolbar
2. Fill in **Shortcut text** (the command you'll type) and **Command** (what it runs)
3. Choose an existing **Section** from the dropdown, or tick **New section** to create one on the fly
4. The **Preview** panel shows the exact line that will be written to your profile
5. Click **Add Alias** — the file is updated, sourced, and the UI reloads

> Shortcut names are validated: only letters, numbers, underscores, hyphens, and dots are allowed.

---

## Adding a Section

1. Click **+ Section** in the toolbar
2. Type a name — the preview shows `### Your Section Name`
3. Click **Add Section** — the new tab appears and is selected automatically

---

## Deleting an Alias

Hover over any alias row to reveal the trash icon on the right. Click it to open a confirmation modal showing the exact line that will be removed. Confirm with **Delete** or dismiss with **Cancel**.

> Only alias-type rows have a delete button. Exports, setopts, and functions are considered hand-crafted config and are not deletable from the UI.

---

## Tab Layout Modes

The **Wrap / Scroll** toggle in the toolbar switches between:

- **Scroll mode** — all tabs in a single horizontal row with a scrollbar; clicking a tab scrolls it into view
- **Wrap mode** — tabs flow across multiple rows (max 4 rows, then vertical scroll within the tab bar)

Your preference is saved to `localStorage` and restored on next launch.

---

## Project Structure

```
misfit-profile-manager/
├── assets/
│   ├── icon.icns          # macOS app icon
│   ├── icon.ico           # Windows app icon (16–256px)
│   ├── icon.iconset/      # macOS iconset source
│   └── icon.png           # Base PNG (1024px)
├── src/
│   ├── main.js            # Electron main process — IPC handlers, profile I/O
│   ├── preload.js         # Context bridge — exposes zshrcAPI to renderer
│   ├── renderer.js        # Webpack entry point
│   ├── App.jsx            # React UI — tabs, table, modals
│   ├── index.html         # HTML shell
│   └── index.css          # Dark theme styles
├── forge.config.js        # Electron Forge build config (all platforms)
├── webpack.main.config.js
├── webpack.renderer.config.js
├── webpack.rules.js
└── LICENSE.md             # The DBAJ License
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Shell | [Electron](https://electronjs.org) 42 |
| UI | [React](https://react.dev) 19 |
| Bundler | Webpack 5 via `@electron-forge/plugin-webpack` |
| Packaging | [Electron Forge](https://www.electronforge.io) 7 |
| Styling | Plain CSS (no framework) |

---

## License

This project is licensed under the **DBAJ License** (Don't Be a Jerk) — see [LICENSE.md](LICENSE.md) for the full text.

The short version: use it, modify it, share it. Give credit. Keep it open. Don't be a jerk about it.

---

## Contributing

Pull requests welcome. If you fix a bug or add something useful, consider opening a PR so others benefit too — that's the spirit of the license.

---

<p align="center">
  Made with questionable judgment and excessive caffeine by <strong>Modular Misfits</strong>
</p>
