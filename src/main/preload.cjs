const { contextBridge, ipcRenderer, webUtils } = require('electron');

const api = {
  getState: () => ipcRenderer.invoke('app:getState'),
  saveSettings: (settings) => ipcRenderer.invoke('app:saveSettings', settings),
  detectPath: () => ipcRenderer.invoke('app:detectPath'),
  chooseFolder: () => ipcRenderer.invoke('app:chooseFolder'),
  fetchCatalog: (force) => ipcRenderer.invoke('catalog:fetch', { force: Boolean(force) }),
  onCatalogProgress: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('catalog:progress', listener);
    return () => ipcRenderer.removeListener('catalog:progress', listener);
  },
  onCatalogPartial: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('catalog:partial', listener);
    return () => ipcRenderer.removeListener('catalog:partial', listener);
  },
  installMod: (mod) => ipcRenderer.invoke('mods:install', mod),
  installLocal: () => ipcRenderer.invoke('mods:installLocal'),
  importFiles: (paths) => ipcRenderer.invoke('mods:importFiles', paths),
  toggleMod: (id, enabled) => ipcRenderer.invoke('mods:toggle', id, enabled),
  uninstallMod: (id) => ipcRenderer.invoke('mods:uninstall', id),
  openFolder: () => ipcRenderer.invoke('mods:openFolder'),
  openModFolder: (id) => ipcRenderer.invoke('mods:openModFolder', id),
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),
  getPathForFile: (file) => webUtils.getPathForFile(file),
  onProgress: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('mods:progress', listener);
    return () => ipcRenderer.removeListener('mods:progress', listener);
  },
};

contextBridge.exposeInMainWorld('api', api);
