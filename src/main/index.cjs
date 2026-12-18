const path = require('node:path');
const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');

const store = require('./store.cjs');
const steam = require('./steam.cjs');
const catalog = require('./catalog.cjs');
const mods = require('./mods.cjs');

let mainWindow;

function currentPath() {
  return store.getSettings().customPath || steam.detectCustomPath();
}

async function buildState() {
  const customPath = currentPath();
  return {
    settings: store.getSettings(),
    installed: await mods.listInstalled(customPath),
    detectedPath: steam.detectCustomPath(),
    ...steam.withExists(customPath),
  };
}

function sendProgress(payload) {
  try {
    mainWindow?.webContents.send('mods:progress', payload);
  } catch {
    /* окно закрылось */
  }
}

function sendCatalogProgress(payload) {
  try {
    mainWindow?.webContents.send('catalog:progress', payload);
  } catch {
    /* окно закрылось */
  }
}

function sendCatalogPartial(payload) {
  try {
    mainWindow?.webContents.send('catalog:partial', payload);
  } catch {
    /* окно закрылось */
  }
}

async function refreshInstalled() {
  const list = await mods.listInstalled(currentPath());
  store.setInstalled(list);
  return list;
}

function registerIpc() {
  ipcMain.handle('app:getState', () => buildState());

  ipcMain.handle('app:saveSettings', async (_event, settings) => {
    store.updateSettings(settings);
    await refreshInstalled();
    return buildState();
  });

  ipcMain.handle('app:detectPath', () => steam.withExists(steam.detectCustomPath()));

  ipcMain.handle('app:chooseFolder', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Выбери папку tf/custom',
      properties: ['openDirectory'],
      defaultPath: currentPath(),
    });
    return result.canceled ? null : result.filePaths[0];
  });

  ipcMain.handle('app:openExternal', async (_event, url) => {
    try {
      await shell.openExternal(url);
    } catch {
      /* пользователь отклонил или ссылка кривая */
    }
  });

  ipcMain.handle('catalog:fetch', (_event, options) =>
    catalog.fetchCatalog(store.getSettings().sources, {
      force: Boolean(options?.force),
      cacheFile: path.join(app.getPath('userData'), 'catalog-cache.json'),
      onProgress: sendCatalogProgress,
      onPartial: sendCatalogPartial,
    }),
  );

  ipcMain.handle('mods:install', async (_event, mod) => {
    const installed = await mods.installMod(mod, currentPath(), sendProgress);
    await refreshInstalled();
    return installed;
  });

  ipcMain.handle('mods:installLocal', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Выбери папку или архив с модом',
      properties: ['openFile', 'openDirectory'],
      filters: [{ name: 'Архивы', extensions: ['zip', '7z', 'rar'] }],
    });
    if (result.canceled || !result.filePaths[0]) return null;
    const installed = await mods.installFromPath(result.filePaths[0], currentPath(), sendProgress);
    await refreshInstalled();
    return installed;
  });

  ipcMain.handle('mods:importFiles', async (_event, paths) => {
    const result = await mods.importFiles(paths, currentPath(), sendProgress);
    await refreshInstalled();
    return result;
  });

  ipcMain.handle('mods:toggle', async (_event, id, enabled) => {
    const list = await mods.toggleMod(currentPath(), id, enabled);
    store.setInstalled(list);
    return list;
  });

  ipcMain.handle('mods:uninstall', async (_event, id) => {
    const list = await mods.uninstallMod(currentPath(), id);
    store.setInstalled(list);
    return list;
  });

  ipcMain.handle('mods:openFolder', async () => {
    await shell.openPath(currentPath());
  });

  ipcMain.handle('mods:openModFolder', async (_event, id) => {
    const mod = (await mods.listInstalled(currentPath())).find((item) => item.id === id);
    if (mod) await shell.openPath(path.join(currentPath(), mod.dirName));
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 920,
    minHeight: 600,
    backgroundColor: '#121417',
    title: 'TF2 Mod Manager',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist-renderer', 'index.html'));
  }

  if (process.env.TF2MM_SMOKE) {
    mainWindow.webContents.on('console-message', (_event, level, message) => {
      console.log(`[renderer:${level}] ${message}`);
    });
    mainWindow.webContents.on('did-finish-load', async () => {
      // Ждём, пока каталог догрузится (первый полный обход GameBanana может занять ~минуту).
      const deadline = Date.now() + 120000;
      let text = '';
      while (Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        try {
          text = await mainWindow.webContents.executeJavaScript(
            'document.body.innerText.replace(/\\s+/g, " ").slice(0, 600)',
          );
        } catch (error) {
          text = `SMOKE_ERR=${error.message}`;
          break;
        }
        if (text.includes('модов') && !text.includes('Загружаем') && !text.includes('Парсим')) break;
      }
      console.log(`SMOKE_TEXT=${text}`);
      app.quit();
    });
  }

  mainWindow.on('closed', () => {
    mainWindow = undefined;
  });
}

app.whenReady().then(() => {
  registerIpc();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
