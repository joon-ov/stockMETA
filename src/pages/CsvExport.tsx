import { useMemo, useState } from 'react'
import {
  Download,
  FileCheck2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileSpreadsheet,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import type { ImageItem } from '@/types'
import { MIN_KEYWORDS, MAX_KEYWORDS } from '@/types'
import { StatusBadge } from '@/components/ui/Badge'

import type { AppSettings } from '@/App'
import type { CsvExportResult } from '@/lib/api'

interface CsvExportProps {
  images: ImageItem[]
  settings: AppSettings
  onExport: (rows: { filename: string; title: string; keywords: string[]; category: number | null }[]) => Promise<CsvExportResult>
  onRemoveImage: (id: string) => void
  onRemoveImages: (ids: string[]) => void
}

interface RowValidation {
  image: ImageItem
  issues: string[]
  valid: boolean
}

function validateForExport(image: ImageItem, settings: AppSettings): string[] {
  const issues: string[] = []
  if (!image.filename.trim()) issues.push('Filename missing')
  if (!image.title.trim()) issues.push('Title missing')
  if (image.title.length > settings.titleMaxLength) issues.push(`Title over ${settings.titleMaxLength} chars`)
  if (image.keywords.length < MIN_KEYWORDS) issues.push(`Keywords: ${image.keywords.length}/${MIN_KEYWORDS} minimum`)
  if (image.keywords.length > MAX_KEYWORDS) issues.push(`Keywords: ${image.keywords.length}/${MAX_KEYWORDS} maximum`)
  if (image.keywords.some((k) => k.includes(' '))) issues.push('Keyword contains space')
  if (image.keywords.some((k) => k !== k.toLowerCase())) issues.push('Keywords not lowercase')
  const unique = new Set(image.keywords.map((k) => k.toLowerCase().trim()))
  if (unique.size !== image.keywords.length) issues.push('Duplicate keywords')
  if (!image.category) issues.push('Category missing')
  return issues
}

function escapeCsvField(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export function CsvExport({ images, settings, onExport, onRemoveImage, onRemoveImages }: CsvExportProps) {
  const [onlyApproved, setOnlyApproved] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(null)
  const [exporting, setExporting] = useState(false)
  const [exportedIds, setExportedIds] = useState<string[] | null>(null)

  const rows: RowValidation[] = useMemo(() => {
    const source = onlyApproved ? images.filter((i) => i.status === 'approved') : images.filter((i) => i.status === 'approved' || i.status === 'ready')
    return source.map((image) => {
      const issues = validateForExport(image, settings)
      return { image, issues, valid: issues.length === 0 }
    })
  }, [images, onlyApproved, settings.titleMaxLength])

  const validRows = rows.filter((r) => r.valid)
  const invalidRows = rows.filter((r) => !r.valid)
  const approvedCount = images.filter((i) => i.status === 'approved').length
  const readyCount = images.filter((i) => i.status === 'ready').length

  // Only offer to remove exported images that are still in the library.
  const exportedImageIds = useMemo(() => {
    if (!exportedIds) return []
    const present = new Set(images.map((img) => img.id))
    return exportedIds.filter((id) => present.has(id))
  }, [exportedIds, images])

  const previewCsv = useMemo(() => {
    const header = ['Filename', 'Title', 'Keywords', 'Category'].join(',')
    const lines = validRows.slice(0, 5).map((r) =>
      [r.image.filename, r.image.title, r.image.keywords.join(', '), String(r.image.category ?? '')]
        .map(escapeCsvField)
        .join(',')
    )
    return [header, ...lines].join('\n')
  }, [validRows])

  const handleExport = async () => {
    setNotice(null)
    setExportedIds(null)
    setExporting(true)
    try {
      const rowsToExport = validRows.map((r) => ({
        filename: r.image.filename,
        title: r.image.title.trim(),
        keywords: r.image.keywords,
        category: r.image.category,
      }))
      const idsToExport = validRows.map((r) => r.image.id)
      const result = await onExport(rowsToExport)
      if (result.canceled) {
        setNotice({ kind: 'info', text: 'Export canceled.' })
      } else if (result.error) {
        setNotice({ kind: 'error', text: result.error })
      } else {
        setExportedIds(idsToExport)
        setNotice({ kind: 'success', text: `Exported ${result.exportedCount ?? rowsToExport.length} row(s) to ${result.filePath || 'CSV file'}.` })
      }
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Export failed.' })
    } finally {
      setExporting(false)
    }
  }

  const handleRemoveExported = () => {
    if (exportedImageIds.length === 0) return
    const count = exportedImageIds.length
    onRemoveImages(exportedImageIds)
    setExportedIds(null)
    setNotice({ kind: 'info', text: `Removed ${count} exported image${count === 1 ? '' : 's'} from the library. Original files were not deleted.` })
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <div className="panel p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[13px] font-medium text-ink-600">Ready for export</p>
              <p className="text-3xl font-semibold tracking-tight text-ink-900 mt-2">{validRows.length}</p>
              <p className="text-[12px] text-ink-600/80 mt-2">Valid rows in current selection</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
              <CheckCircle2 size={18} className="text-emerald-700" />
            </div>
          </div>
        </div>
        <div className="panel p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[13px] font-medium text-ink-600">Blocked by errors</p>
              <p className="text-3xl font-semibold tracking-tight text-ink-900 mt-2">{invalidRows.length}</p>
              <p className="text-[12px] text-ink-600/80 mt-2">Must be fixed before export</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
              <AlertTriangle size={18} className="text-amber-700" />
            </div>
          </div>
        </div>
        <div className="panel p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[13px] font-medium text-ink-600">Approved images</p>
              <p className="text-3xl font-semibold tracking-tight text-ink-900 mt-2">{approvedCount}</p>
              <p className="text-[12px] text-ink-600/80 mt-2">Marked as approved</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center">
              <ShieldCheck size={18} className="text-sky-700" />
            </div>
          </div>
        </div>
        <div className="panel p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[13px] font-medium text-ink-600">Awaiting review</p>
              <p className="text-3xl font-semibold tracking-tight text-ink-900 mt-2">{readyCount}</p>
              <p className="text-[12px] text-ink-600/80 mt-2">Ready but not approved</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-paper-100 flex items-center justify-center">
              <FileSpreadsheet size={18} className="text-ink-700" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 panel">
          <div className="px-6 py-5 border-b border-paper-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-semibold text-ink-900">Export review</h2>
              <p className="text-[12px] text-ink-600 mt-0.5">Only valid rows can be included in the Adobe Stock CSV.</p>
            </div>
            <label className="inline-flex items-center gap-2 text-[13px] text-ink-700 select-none">
              <input
                type="checkbox"
                checked={onlyApproved}
                onChange={(e) => setOnlyApproved(e.target.checked)}
                className="w-4 h-4 rounded border-paper-300 text-brand-600 focus:ring-brand-500"
              />
              Approved only
            </label>
          </div>
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-paper-200 bg-paper-50/70 text-left">
                  <th className="px-5 py-3 text-[11px] font-semibold tracking-[0.08em] uppercase text-ink-600">File</th>
                  <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.08em] uppercase text-ink-600">Title</th>
                  <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.08em] uppercase text-ink-600">Keywords</th>
                  <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.08em] uppercase text-ink-600">Category</th>
                  <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.08em] uppercase text-ink-600">Status</th>
                  <th className="px-5 py-3 text-[11px] font-semibold tracking-[0.08em] uppercase text-ink-600">Validation</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-200">
                {rows.map(({ image, issues, valid }) => (
                  <tr key={image.id} className="hover:bg-paper-50/60 align-top">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <img src={image.thumbnail} alt={image.filename} className="w-9 h-9 rounded-md object-cover bg-paper-200 border border-paper-200" />
                        <span className="font-medium text-ink-900 truncate max-w-[180px]">{image.filename}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-700 max-w-[260px]">
                      <p className="line-clamp-2 text-[13px] leading-relaxed">{image.title || <span className="text-ink-500 italic">Missing</span>}</p>
                    </td>
                    <td className="px-4 py-3 text-ink-700 tabular-nums">
                      <span className={
                        image.keywords.length >= MIN_KEYWORDS && image.keywords.length <= MAX_KEYWORDS
                          ? 'text-emerald-700 font-medium'
                          : 'text-amber-700 font-medium'
                      }>
                        {image.keywords.length}
                      </span>
                      <span className="text-ink-500"> / {MIN_KEYWORDS}–{MAX_KEYWORDS}</span>
                    </td>
                    <td className="px-4 py-3 text-ink-700 tabular-nums">{image.category ?? <span className="text-ink-500">—</span>}</td>
                    <td className="px-4 py-3"><StatusBadge status={image.status} /></td>
                    <td className="px-5 py-3">
                      {valid ? (
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-emerald-700">
                          <CheckCircle2 size={14} /> Ready
                        </span>
                      ) : (
                        <div className="text-[12px] text-rose-700">
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <XCircle size={14} /> {issues.length} issue{issues.length === 1 ? '' : 's'}
                          </span>
                          <p className="text-rose-600/90 mt-1 leading-relaxed">{issues.join(' · ')}</p>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => onRemoveImage(image.id)}
                        className="p-1.5 rounded-md text-ink-600/60 hover:text-rose-700 hover:bg-rose-50"
                        aria-label={`Remove ${image.filename}`}
                        title="Remove image from session"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-[13px] text-ink-600">
                      No images available for export. Generate metadata and mark images as ready or approved.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          <div className="panel p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
                <FileCheck2 size={18} className="text-brand-600" />
              </div>
              <div>
                <h3 className="text-[15px] font-semibold text-ink-900">Export CSV</h3>
                <p className="text-[12px] text-ink-600">Adobe Stock compatible format</p>
              </div>
            </div>

            <div className="space-y-3 text-[13px] text-ink-700 mb-5">
              <div className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                <span>Columns: <span className="font-medium text-ink-900">Filename, Title, Keywords, Category</span></span>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                <span>UTF-8 encoding, commas and quotes escaped</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                <span>Category exported as numeric Adobe Stock ID</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                <span>Only validated rows are included</span>
              </div>
            </div>

            <button
              onClick={handleExport}
              disabled={validRows.length === 0 || exporting}
              className="btn-primary w-full justify-center"
            >
              <Download size={16} />
              {exporting ? 'Exporting...' : 'Export Adobe Stock CSV'}
            </button>
            <p className="text-[11px] text-ink-600 mt-3 leading-relaxed">
              {validRows.length === 0
                ? 'No valid rows to export. Fix validation issues first.'
                : `${validRows.length} valid row${validRows.length === 1 ? '' : 's'} will be exported.`}
            </p>
            <p className="text-[11px] text-ink-600 mt-2 leading-relaxed">
              After saving, use <span className="font-medium text-ink-900">Remove exported images</span> so the same files are not included in your next CSV.
            </p>

            {notice && (
              <div className={`mt-4 rounded-lg border p-3 text-[12px] leading-relaxed ${
                notice.kind === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' :
                notice.kind === 'error' ? 'border-rose-200 bg-rose-50 text-rose-900' :
                'border-paper-300 bg-paper-50 text-ink-800'
              }`}>
                <p className="whitespace-pre-wrap">{notice.text}</p>
                <button onClick={() => setNotice(null)} className="mt-2 font-medium underline underline-offset-2">Dismiss</button>
              </div>
            )}

            {exportedImageIds.length > 0 && (
              <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-[12px] leading-relaxed text-emerald-900">
                <p>
                  Remove {exportedImageIds.length} exported image{exportedImageIds.length === 1 ? '' : 's'} from the library
                  so {exportedImageIds.length === 1 ? 'it is' : 'they are'} not included in your next CSV.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <button
                    onClick={handleRemoveExported}
                    className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-white px-2.5 py-1.5 font-medium text-emerald-800 hover:bg-emerald-100"
                  >
                    <Trash2 size={13} />
                    Remove exported images
                  </button>
                  <button onClick={() => setExportedIds(null)} className="font-medium text-emerald-800 underline underline-offset-2">
                    Keep them
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="panel p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-ink-900">CSV preview</h3>
              <span className="text-[11px] text-ink-600">First {Math.min(validRows.length, 5)} valid rows</span>
            </div>
            <pre className="bg-ink-950 text-ink-100 rounded-xl p-4 text-[11px] leading-relaxed overflow-auto max-h-[320px] font-mono whitespace-pre-wrap break-all">
              {previewCsv || 'Filename,Title,Keywords,Category'}
            </pre>
            <p className="text-[11px] text-ink-600 mt-3">
              Preview reflects the exact 4-column structure required by Adobe Stock.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
