export type ImageStatus = 'pending' | 'processing' | 'ready' | 'approved' | 'error'

export interface ImageItem {
  id: string
  filename: string
  path: string
  thumbnail: string
  width: number
  height: number
  sizeKb: number
  status: ImageStatus
  title: string
  keywords: string[]
  category: number | null
  categoryName: string
  errorMessage?: string
  hash?: string
}

export interface AppSettings {
  ollamaUrl: string
  model: string
  autoGenerateOnImport: boolean
  titleMaxLength: number
  keywordCount: number
}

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
