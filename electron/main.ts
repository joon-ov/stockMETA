import { app, BrowserWindow, Menu, dialog, ipcMain, shell } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { loadSettings, saveSettings, getDefaultSettings } from './services/settings'
import { selectImageFiles, selectImageFolder, scanImages } from './services/images'
import { testOllamaConnection, analyzeImageWithOllama } from './services/ollama'
import { exportAdobeStockCsv } from './services/csv'
import type { AppSettings, CsvExportRow } from './types'

// Keep the product name consistent in menus, installers, and the per-user data folder.
app.setName('StockMeta')

// Windows taskbar grouping and notification identity.
app.setAppUserModelId('com.stockmeta.app')

function migrateLegacySettings(): void {
  try {
    const currentDir = app.getPath('userData')
    const legacyDir = path.join(app.getPath('appData'), 'adobe-stock-metadata-automation')
    if (path.resolve(currentDir) === path.resolve(legacyDir)) {
      return
    }

    const currentSettings = path.join(currentDir, 'settings.json')
    const legacySettings = path.join(legacyDir, 'settings.json')
    if (!fs.existsSync(currentSettings) && fs.existsSync(legacySettings)) {
      fs.mkdirSync(currentDir, { recursive: true })
      fs.copyFileSync(legacySettings, currentSettings)
    }
  } catch {
    // Migration is best-effort; the app falls back to defaults.
  }
}

// Allow tests to isolate persisted settings from the real app profile.
if (process.env.STOCKMETA_USER_DATA_DIR) {
  app.setPath('userData', process.env.STOCKMETA_USER_DATA_DIR)
} else {
  migrateLegacySettings()
}

let mainWindow: BrowserWindow | null = null

function getPreloadPath(): string {
  return path.join(__dirname, 'preload.js')
}

function getRendererUrl(): string | null {
  // In dev, electron is launched with the Vite dev server URL.
  return process.env.VITE_DEV_SERVER_URL || null
}

async function createWindow(): Promise<void> {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 960,
    minWidth: 1180,
    minHeight: 760,
    backgroundColor: '#f5f4f0',
    title: 'StockMeta',
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  const devUrl = getRendererUrl()
  if (devUrl) {
    await mainWindow.loadURL(devUrl)
    if (process.env.ELECTRON_OPEN_DEVTOOLS === '1') {
      mainWindow.webContents.openDevTools({ mode: 'detach' })
    }
  } else {
    await mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function registerApplicationMenu(): void {
  const isMac = process.platform === 'darwin'
  const devViewItems: Electron.MenuItemConstructorOptions[] = app.isPackaged
    ? []
    : [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
      ]

  const template: Electron.MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' as const },
              { type: 'separator' as const },
              { role: 'hide' as const },
              { role: 'hideOthers' as const },
              { role: 'unhide' as const },
              { type: 'separator' as const },
              { role: 'quit' as const },
            ],
          },
        ]
      : []),
    {
      label: 'File',
      submenu: [isMac ? { role: 'close' as const } : { role: 'quit' as const }],
    },
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        ...devViewItems,
        { role: 'resetZoom' as const },
        { role: 'zoomIn' as const },
        { role: 'zoomOut' as const },
        { type: 'separator' as const },
        { role: 'togglefullscreen' as const },
      ],
    },
    { role: 'windowMenu' },
    {
      role: 'help',
      submenu: [
        {
          label: 'About StockMeta',
          click: () => {
            void dialog.showMessageBox({
              type: 'info',
              title: 'About StockMeta',
              message: `StockMeta ${app.getVersion()}`,
              detail:
                'Local Adobe Stock metadata generation with Ollama.\nAll image analysis stays on this machine.',
              buttons: ['OK'],
            })
          },
        },
      ],
    },
  ]

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

function registerIpcHandlers(): void {
  ipcMain.handle('settings:get', async () => {
    return loadSettings()
  })

  ipcMain.handle('settings:save', async (_event, settings: AppSettings) => {
    return saveSettings(settings)
  })

  ipcMain.handle('settings:defaults', async () => {
    return getDefaultSettings()
  })

  ipcMain.handle('ollama:test', async (_event, ollamaUrl: string) => {
    return testOllamaConnection(ollamaUrl)
  })

  ipcMain.handle('images:selectFiles', async () => {
    return selectImageFiles()
  })

  ipcMain.handle('images:selectFolder', async () => {
    return selectImageFolder()
  })

  ipcMain.handle('images:scan', async (_event, filePaths: string[], existingHashes: string[] = []) => {
    return scanImages(filePaths, existingHashes)
  })

  ipcMain.handle('ollama:analyzeImage', async (_event, payload: { filePath: string; settings: AppSettings }) => {
    return analyzeImageWithOllama(payload.filePath, payload.settings)
  })

  ipcMain.handle('csv:export', async (_event, payload: { rows: CsvExportRow[]; settings: AppSettings }) => {
    return exportAdobeStockCsv(payload.rows, payload.settings)
  })
}

app.whenReady().then(async () => {
  registerApplicationMenu()
  registerIpcHandlers()
  await createWindow()

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
