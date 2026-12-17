import { contextBridge, ipcRenderer } from 'electron'
import type { AppSettings, CsvExportResult, CsvExportRow, GeneratedMetadata, ImageItem, OllamaTestResult } from './types'

const api = {
  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings: AppSettings): Promise<AppSettings> => ipcRenderer.invoke('settings:save', settings),
  getDefaultSettings: (): Promise<AppSettings> => ipcRenderer.invoke('settings:defaults'),
  testOllama: (ollamaUrl: string): Promise<OllamaTestResult> => ipcRenderer.invoke('ollama:test', ollamaUrl),
  selectImages: (): Promise<string[]> => ipcRenderer.invoke('images:selectFiles'),
  selectFolder: (): Promise<string[]> => ipcRenderer.invoke('images:selectFolder'),
  scanImages: (filePaths: string[], existingHashes: string[] = []): Promise<ImageItem[]> =>
    ipcRenderer.invoke('images:scan', filePaths, existingHashes),
  analyzeImage: (payload: { filePath: string; settings: AppSettings }): Promise<GeneratedMetadata> =>
    ipcRenderer.invoke('ollama:analyzeImage', payload),
  exportCsv: (payload: { rows: CsvExportRow[]; settings: AppSettings }): Promise<CsvExportResult> =>
    ipcRenderer.invoke('csv:export', payload),
}

contextBridge.exposeInMainWorld('api', api)

export type ElectronApi = typeof api
