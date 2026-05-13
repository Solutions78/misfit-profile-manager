const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('zshrcAPI', {
  read: () => ipcRenderer.invoke('zshrc:read'),
  addAlias: (data) => ipcRenderer.invoke('zshrc:add-alias', data),
  addSection: (title) => ipcRenderer.invoke('zshrc:add-section', title),
  deleteEntry: (raw) => ipcRenderer.invoke('zshrc:delete-entry', raw),
  editEntry: (data) => ipcRenderer.invoke('zshrc:edit-entry', data),
  renameSection: (data) => ipcRenderer.invoke('zshrc:rename-section', data),
});
