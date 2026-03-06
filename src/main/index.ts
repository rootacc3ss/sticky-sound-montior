import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 320,
    height: 480,
    show: false,
    autoHideMenuBar: true,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.electron')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC handlers
  ipcMain.on('log-threshold-breach', (event, data) => {
    try {
      const userDataPath = app.getPath('userData')
      const logFilePath = join(userDataPath, 'threshold_breaches.log')
      const logEntry = `[${data.timestamp}] Peak dB: ${data.decibels} (Threshold: ${data.threshold})\n`
      
      require('fs').appendFileSync(logFilePath, logEntry, 'utf8')
    } catch (err) {
      console.error('Failed to write log file:', err)
    }
  })

  ipcMain.handle('toggle-always-on-top', (event, alwaysOnTop) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (win) {
      win.setAlwaysOnTop(alwaysOnTop)
    }
    return alwaysOnTop
  })

  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})