import type { AppSettings } from '@/App'
import type { ImageItem } from '@/types'

export interface GeneratedMetadata {
  title: string
  keywords: string[]
  category: number | null
  categoryName: string
}

export interface OllamaTestResult {
  ok: boolean
  models: string[]
  error?: string
  message?: string
}

export interface CsvExportRow {
  filename: string
  title: string
  keywords: string[]
  category: number | null
}

export interface CsvExportResult {
  canceled: boolean
  filePath?: string
  exportedCount?: number
  error?: string
}

export interface DesktopApi {
  getSettings: () => Promise<AppSettings>
  saveSettings: (settings: AppSettings) => Promise<AppSettings>
  getDefaultSettings: () => Promise<AppSettings>
  testOllama: (ollamaUrl: string) => Promise<OllamaTestResult>
  selectImages: () => Promise<string[]>
  selectFolder: () => Promise<string[]>
  scanImages: (filePaths: string[], existingHashes?: string[]) => Promise<ImageItem[]>
  analyzeImage: (payload: { filePath: string; settings: AppSettings }) => Promise<GeneratedMetadata>
  exportCsv: (payload: { rows: CsvExportRow[]; settings: AppSettings }) => Promise<CsvExportResult>
}

declare global {
  interface Window {
    api?: DesktopApi
  }
}

export function getApi(): DesktopApi | null {
  if (typeof window !== 'undefined' && window.api) return window.api
  return null
}

export function isDesktop(): boolean {
  return getApi() !== null
}
