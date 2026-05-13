const { app, BrowserWindow, ipcMain, nativeImage } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { exec } = require('node:child_process');

if (require('electron-squirrel-startup')) {
  app.quit();
}

// Resolve the correct shell profile path per platform.
// On Windows, target the PowerShell profile ($PROFILE equivalent).
function resolveProfilePath() {
  if (process.platform === 'win32') {
    const psProfile = path.join(
      process.env.USERPROFILE || os.homedir(),
      'Documents', 'WindowsPowerShell', 'Microsoft.PowerShell_profile.ps1'
    );
    return psProfile;
  }
  return path.join(os.homedir(), '.zshrc');
}

// Source command differs per platform.
function sourceCommand(profilePath) {
  if (process.platform === 'win32') {
    return `powershell -NoProfile -Command ". '${profilePath}'"`;
  }
  return `zsh -l -c "source '${profilePath}'"`;
}

// On Windows, aliases use PowerShell Set-Alias / function syntax.
function formatAlias(shortcut, command) {
  if (process.platform === 'win32') {
    // Simple word commands → Set-Alias; anything with args → function wrapper
    if (/^[^\s]+$/.test(command)) {
      return `Set-Alias -Name ${shortcut} -Value ${command}`;
    }
    return `function ${shortcut} { ${command} }`;
  }
  return `alias ${shortcut}='${command}'`;
}

const PROFILE_PATH = resolveProfilePath();

// Ensure the profile file exists (important on Windows where it may not yet exist)
function ensureProfileExists() {
  if (!fs.existsSync(PROFILE_PATH)) {
    fs.mkdirSync(path.dirname(PROFILE_PATH), { recursive: true });
    fs.writeFileSync(PROFILE_PATH, '', 'utf8');
  }
}

const createWindow = () => {
  const iconPath = path.join(__dirname, '..', 'assets',
    process.platform === 'win32' ? 'icon.ico' : 'icon.png');
  const mainWindow = new BrowserWindow({
    width: 1100,
    height: 750,
    minWidth: 800,
    minHeight: 500,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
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

// --- IPC: read profile ---
ipcMain.handle('zshrc:read', () => {
  try {
    ensureProfileExists();
    return {
      ok: true,
      content: fs.readFileSync(PROFILE_PATH, 'utf8'),
      platform: process.platform,
      profilePath: PROFILE_PATH,
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

// --- IPC: add alias ---
ipcMain.handle('zshrc:add-alias', async (_event, { section, shortcut, command }) => {
  try {
    ensureProfileExists();
    let content = fs.readFileSync(PROFILE_PATH, 'utf8');
    const aliasLine = formatAlias(shortcut, command);
    const sectionHeader = `### ${section}`;

    if (content.includes(aliasLine)) {
      return { ok: false, error: 'Alias already exists.' };
    }

    const lines = content.split('\n');
    const headerIdx = lines.findIndex(l => l.trim() === sectionHeader);

    if (headerIdx === -1) {
      const trimmed = content.trimEnd();
      content = `${trimmed}\n\n${sectionHeader}\n${aliasLine}\n`;
    } else {
      let insertIdx = headerIdx + 1;
      while (insertIdx < lines.length && !lines[insertIdx].startsWith('### ')) {
        insertIdx++;
      }
      let lastContent = insertIdx - 1;
      while (lastContent > headerIdx && lines[lastContent].trim() === '') {
        lastContent--;
      }
      lines.splice(lastContent + 1, 0, aliasLine);
      content = lines.join('\n');
    }

    fs.writeFileSync(PROFILE_PATH, content, 'utf8');

    await new Promise((resolve) => {
      exec(sourceCommand(PROFILE_PATH), () => resolve());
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
    ensureProfileExists();
    let content = fs.readFileSync(PROFILE_PATH, 'utf8');
    if (content.includes(sectionHeader)) {
      return { ok: false, error: 'A section with that name already exists.' };
    }
    content = `${content.trimEnd()}\n\n${sectionHeader}\n`;
    fs.writeFileSync(PROFILE_PATH, content, 'utf8');
    return { ok: true, content };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

// --- IPC: edit entry (find old raw line, replace with new raw line) ---
ipcMain.handle('zshrc:edit-entry', async (_event, { oldRaw, newRaw }) => {
  try {
    ensureProfileExists();
    let content = fs.readFileSync(PROFILE_PATH, 'utf8');
    const lines = content.split('\n');
    const idx = lines.findIndex(l => l.trim() === oldRaw.trim());
    if (idx === -1) return { ok: false, error: 'Original entry not found in file.' };
    if (lines.some((l, i) => i !== idx && l.trim() === newRaw.trim())) {
      return { ok: false, error: 'An identical entry already exists.' };
    }
    lines[idx] = newRaw;
    content = lines.join('\n');
    fs.writeFileSync(PROFILE_PATH, content, 'utf8');
    await new Promise((resolve) => {
      exec(sourceCommand(PROFILE_PATH), () => resolve());
    });
    return { ok: true, content };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

// --- IPC: rename section (replace ### OldTitle with ### NewTitle) ---
ipcMain.handle('zshrc:rename-section', async (_event, { oldTitle, newTitle }) => {
  try {
    ensureProfileExists();
    const oldHeader = `### ${oldTitle.trim()}`;
    const newHeader = `### ${newTitle.trim()}`;
    let content = fs.readFileSync(PROFILE_PATH, 'utf8');
    if (!content.includes(oldHeader)) return { ok: false, error: 'Section not found.' };
    if (content.includes(newHeader)) return { ok: false, error: 'A section with that name already exists.' };
    content = content.replace(oldHeader, newHeader);
    fs.writeFileSync(PROFILE_PATH, content, 'utf8');
    return { ok: true, content };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

// --- IPC: delete entry ---
ipcMain.handle('zshrc:delete-entry', async (_event, raw) => {
  try {
    ensureProfileExists();
    let content = fs.readFileSync(PROFILE_PATH, 'utf8');
    const lines = content.split('\n');
    const idx = lines.findIndex(l => l.trim() === raw.trim());
    if (idx === -1) return { ok: false, error: 'Entry not found in file.' };
    lines.splice(idx, 1);
    content = lines.join('\n');
    fs.writeFileSync(PROFILE_PATH, content, 'utf8');
    await new Promise((resolve) => {
      exec(sourceCommand(PROFILE_PATH), () => resolve());
    });
    return { ok: true, content };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});
