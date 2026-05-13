const { app, BrowserWindow, ipcMain, nativeImage } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { exec } = require('node:child_process');

if (require('electron-squirrel-startup')) {
  app.quit();
}

const ZSHRC_PATH = path.join(process.env.HOME, '.zshrc');

const createWindow = () => {
  const iconPath = path.join(__dirname, '..', 'assets', 'icon.png');
  const mainWindow = new BrowserWindow({
    width: 1100,
    height: 750,
    minWidth: 800,
    minHeight: 500,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#1a1a2e',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadURL(MAIN_WINDOW_WEBPACK_ENTRY);
};

app.whenReady().then(() => {
  const iconPath = path.join(__dirname, '..', 'assets', 'icon.png');
  if (process.platform === 'darwin' && fs.existsSync(iconPath)) {
    app.dock.setIcon(nativeImage.createFromPath(iconPath));
  }
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// --- IPC: read .zshrc ---
ipcMain.handle('zshrc:read', () => {
  try {
    return { ok: true, content: fs.readFileSync(ZSHRC_PATH, 'utf8') };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

// --- IPC: add alias ---
ipcMain.handle('zshrc:add-alias', async (_event, { section, shortcut, command }) => {
  try {
    let content = fs.readFileSync(ZSHRC_PATH, 'utf8');
    const aliasLine = `alias ${shortcut}='${command}'`;
    const sectionHeader = `### ${section}`;

    if (content.includes(aliasLine)) {
      return { ok: false, error: 'Alias already exists.' };
    }

    const lines = content.split('\n');
    const headerIdx = lines.findIndex(l => l.trim() === sectionHeader);

    if (headerIdx === -1) {
      // Section not found — append new section at end
      const trimmed = content.trimEnd();
      content = `${trimmed}\n\n${sectionHeader}\n${aliasLine}\n`;
    } else {
      // Find the end of this section (next ### header or EOF)
      let insertIdx = headerIdx + 1;
      while (insertIdx < lines.length && !lines[insertIdx].startsWith('### ')) {
        insertIdx++;
      }
      // Walk back past trailing blank lines to keep it tidy
      let lastContent = insertIdx - 1;
      while (lastContent > headerIdx && lines[lastContent].trim() === '') {
        lastContent--;
      }
      lines.splice(lastContent + 1, 0, aliasLine);
      content = lines.join('\n');
    }

    fs.writeFileSync(ZSHRC_PATH, content, 'utf8');

    // Source the updated file in a login shell so PATH/env are correct
    await new Promise((resolve, reject) => {
      exec(`zsh -l -c "source ${ZSHRC_PATH}"`, (err) => {
        if (err) reject(err); else resolve();
      });
    });

    return { ok: true, content };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

// --- IPC: add section ---
ipcMain.handle('zshrc:add-section', async (_event, title) => {
  try {
    if (!title || !title.trim()) return { ok: false, error: 'Section title is required.' };
    const sectionHeader = `### ${title.trim()}`;
    let content = fs.readFileSync(ZSHRC_PATH, 'utf8');
    if (content.includes(sectionHeader)) {
      return { ok: false, error: 'A section with that name already exists.' };
    }
    content = `${content.trimEnd()}\n\n${sectionHeader}\n`;
    fs.writeFileSync(ZSHRC_PATH, content, 'utf8');
    return { ok: true, content };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

// --- IPC: delete entry ---
ipcMain.handle('zshrc:delete-entry', async (_event, raw) => {
  try {
    let content = fs.readFileSync(ZSHRC_PATH, 'utf8');
    const lines = content.split('\n');
    const idx = lines.findIndex(l => l.trim() === raw.trim());
    if (idx === -1) return { ok: false, error: 'Entry not found in file.' };
    lines.splice(idx, 1);
    content = lines.join('\n');
    fs.writeFileSync(ZSHRC_PATH, content, 'utf8');
    await new Promise((resolve, reject) => {
      exec(`zsh -l -c "source ${ZSHRC_PATH}"`, (err) => {
        if (err) reject(err); else resolve();
      });
    });
    return { ok: true, content };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});
