import { app, BrowserWindow } from 'electron';

/**
 * Auto-updater module for HeyWorkly.
 * Uses electron-updater with GitHub Releases as the update source.
 * Gracefully degrades if electron-updater is not installed.
 */

interface UpdateInfo {
  version: string;
  releaseNotes?: string;
  releaseDate?: string;
}

let autoUpdater: any = null;

function getAutoUpdater() {
  if (autoUpdater) return autoUpdater;
  try {
    const mod = require('electron-updater');
    autoUpdater = mod.autoUpdater;
    return autoUpdater;
  } catch {
    return null;
  }
}

export function setupAutoUpdater(mainWindow: BrowserWindow): void {
  const updater = getAutoUpdater();
  if (!updater) return;

  updater.autoDownload = false;
  updater.autoInstallOnAppQuit = true;

  updater.on('checking-for-update', () => {
    mainWindow.webContents.send('updater:status', { status: 'checking' });
  });

  updater.on('update-available', (info: UpdateInfo) => {
    mainWindow.webContents.send('updater:status', {
      status: 'available',
      version: info.version,
      releaseNotes: info.releaseNotes,
    });
  });

  updater.on('update-not-available', () => {
    mainWindow.webContents.send('updater:status', { status: 'up-to-date' });
  });

  updater.on('download-progress', (progress: { percent: number; bytesPerSecond: number }) => {
    mainWindow.webContents.send('updater:status', {
      status: 'downloading',
      percent: Math.round(progress.percent),
      speed: progress.bytesPerSecond,
    });
  });

  updater.on('update-downloaded', (info: UpdateInfo) => {
    mainWindow.webContents.send('updater:status', {
      status: 'ready',
      version: info.version,
    });
  });

  updater.on('error', (err: Error) => {
    mainWindow.webContents.send('updater:status', {
      status: 'error',
      error: err.message,
    });
  });
}

export function checkForUpdates(): void {
  const updater = getAutoUpdater();
  if (updater) updater.checkForUpdates();
}

export function downloadUpdate(): void {
  const updater = getAutoUpdater();
  if (updater) updater.downloadUpdate();
}

export function installUpdate(): void {
  const updater = getAutoUpdater();
  if (updater) updater.quitAndInstall(false, true);
}

export function registerUpdaterIPC(ipcMain: any, mainWindow: BrowserWindow): void {
  ipcMain.handle('updater:check', async () => {
    checkForUpdates();
    return true;
  });

  ipcMain.handle('updater:download', async () => {
    downloadUpdate();
    return true;
  });

  ipcMain.handle('updater:install', async () => {
    installUpdate();
    return true;
  });

  ipcMain.handle('updater:version', async () => {
    return app.getVersion();
  });
}
