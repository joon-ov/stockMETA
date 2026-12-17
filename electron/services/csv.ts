import { dialog } from 'electron'
import fs from 'node:fs'
import type { AppSettings, CsvExportResult, CsvExportRow } from '../types'
import { validateMetadata } from './metadata'

const HEADER = ['Filename', 'Title', 'Keywords', 'Category'] as const

function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

function rowToCsvLine(row: CsvExportRow): string {
  const keywords = row.keywords.join(', ')
  const fields = [row.filename, row.title, keywords, row.category == null ? '' : String(row.category)]
  return fields.map((f) => escapeCsvField(String(f))).join(',')
}

export async function exportAdobeStockCsv(
  rows: CsvExportRow[],
  settings: AppSettings,
): Promise<CsvExportResult> {
  // Validate all rows before exporting.
  const invalid: string[] = []
  rows.forEach((row, index) => {
    const issues = validateMetadata(
      { title: row.title, keywords: row.keywords, category: row.category },
      settings,
    )
    if (!row.filename.trim()) issues.unshift('Filename is missing.')
    if (issues.length > 0) {
      invalid.push(`${row.filename || `Row ${index + 1}`}: ${issues.join(' ')}`)
    }
  })

  if (invalid.length > 0) {
    return {
      canceled: false,
      error: `Cannot export: ${invalid.length} row(s) have invalid metadata.\n${invalid.slice(0, 8).join('\n')}${invalid.length > 8 ? `\n...and ${invalid.length - 8} more.` : ''}`,
    }
  }

  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'Export Adobe Stock CSV',
    defaultPath: 'adobe-stock-metadata.csv',
    filters: [{ name: 'CSV', extensions: ['csv'] }],
  })

  if (canceled || !filePath) {
    return { canceled: true }
  }

  const lines = [HEADER.join(','), ...rows.map(rowToCsvLine)]
  const csv = lines.join('\n') + '\n'
  await fs.promises.writeFile(filePath, csv, { encoding: 'utf8' })

  return { canceled: false, filePath, exportedCount: rows.length }
}
