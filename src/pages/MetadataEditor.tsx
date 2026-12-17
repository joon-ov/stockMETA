import { useMemo, useState } from 'react'
import {
  Sparkles,
  Check,
  X,
  RefreshCw,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Copy,
  Info,
  Wand2,
  Plus,
  Trash2,
} from 'lucide-react'
import type { ImageItem } from '@/types'
import { ADOBE_CATEGORIES, MIN_KEYWORDS, MAX_KEYWORDS } from '@/types'
import type { AppSettings } from '@/App'
import { StatusBadge } from '@/components/ui/Badge'

interface MetadataEditorProps {
  images: ImageItem[]
  selectedImage: ImageItem | null
  onSelectImage: (id: string) => void
  onUpdateImage: (id: string, patch: Partial<ImageItem>) => void
  onApprove: (id: string) => void
  onReject: (id: string) => void
  onRegenerate: (id: string) => void | Promise<void>
  onBulkGenerate: () => void | Promise<void>
  onRemoveImage: (id: string) => void
  busyMessage?: string | null
  settings: AppSettings
}

function normalizeKeyword(value: string) {
  return value.trim().toLowerCase()
}

export function MetadataEditor({
  images,
  selectedImage,
  onSelectImage,
  onUpdateImage,
  onApprove,
  onReject,
  onRegenerate,
  onBulkGenerate,
  onRemoveImage,
  busyMessage,
  settings,
}: MetadataEditorProps) {
  const [keywordInput, setKeywordInput] = useState('')
  const [bulkMessage, setBulkMessage] = useState<string | null>(null)

  const currentIndex = selectedImage ? images.findIndex((i) => i.id === selectedImage.id) : -1
  const canPrev = currentIndex > 0
  const canNext = currentIndex >= 0 && currentIndex < images.length - 1

  const goPrev = () => { if (canPrev) onSelectImage(images[currentIndex - 1].id) }
  const goNext = () => { if (canNext) onSelectImage(images[currentIndex + 1].id) }

  const validation = useMemo(() => {
    if (!selectedImage) return null
    const issues: string[] = []
    const warnings: string[] = []
    const title = selectedImage.title.trim()
    if (!title) issues.push('Title is required.')
    if (title.length > settings.titleMaxLength) issues.push(`Title is ${title.length} characters (max ${settings.titleMaxLength}).`)
    if (/-/.test(title)) warnings.push('Title contains a dash; Adobe Stock titles should avoid dashes.')

    const keywords = selectedImage.keywords
    if (keywords.length < MIN_KEYWORDS) {
      issues.push(`At least ${MIN_KEYWORDS} keywords required (currently ${keywords.length}).`)
    }
    if (keywords.length > MAX_KEYWORDS) {
      issues.push(`Adobe Stock allows a maximum of ${MAX_KEYWORDS} keywords (currently ${keywords.length}).`)
    }
    if (keywords.some((k) => k !== k.toLowerCase())) warnings.push('All keywords must be lowercase.')
    if (keywords.some((k) => k.trim().includes(' '))) issues.push('Keywords must be single words only.')
    const seen = new Set<string>()
    let hasDup = false
    for (const k of keywords) { const n = normalizeKeyword(k); if (seen.has(n)) hasDup = true; seen.add(n) }
    if (hasDup) issues.push('Duplicate keywords detected.')
    if (!selectedImage.category) issues.push('Category is required.')

    return { issues, warnings, isValid: issues.length === 0 }
  }, [selectedImage, settings.titleMaxLength])

  const handleTitleChange = (value: string) => {
    if (!selectedImage) return
    onUpdateImage(selectedImage.id, { title: value })
  }

  const handleCategoryChange = (value: string) => {
    if (!selectedImage) return
    const id = value ? Number(value) : null
    const cat = ADOBE_CATEGORIES.find((c) => c.id === id)
    onUpdateImage(selectedImage.id, { category: id, categoryName: cat?.name ?? '' })
  }

  const addKeyword = () => {
    if (!selectedImage) return
    const raw = keywordInput
    const parts = raw.split(/[,\n]/).map(normalizeKeyword).filter(Boolean)
    if (parts.length === 0) return
    const existing = new Set(selectedImage.keywords.map(normalizeKeyword))
    const next = [...selectedImage.keywords]
    for (const p of parts) {
      if (!existing.has(p) && !p.includes(' ')) {
        if (next.length >= MAX_KEYWORDS) break
        next.push(p)
        existing.add(p)
      } else if (!existing.has(p) && p.includes(' ')) {
        // split multi-word into tokens as a convenience, but keep single words only
        for (const token of p.split(/\s+/).filter(Boolean)) {
          if (!existing.has(token) && next.length < MAX_KEYWORDS) { next.push(token); existing.add(token) }
        }
      }
    }
    onUpdateImage(selectedImage.id, { keywords: next })
    setKeywordInput('')
  }

  const removeKeyword = (keyword: string) => {
    if (!selectedImage) return
    onUpdateImage(selectedImage.id, { keywords: selectedImage.keywords.filter((k) => k !== keyword) })
  }

  const handleKeywordKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addKeyword()
    }
  }

  const handleBulkGenerate = async () => {
    const pending = images.filter((i) => i.status === 'pending' || i.status === 'error')
    if (pending.length === 0) {
      setBulkMessage('No pending or failed images to process.')
      window.setTimeout(() => setBulkMessage(null), 2500)
      return
    }
    setBulkMessage(`Starting bulk generation for ${pending.length} image${pending.length === 1 ? '' : 's'}...`)
    await onBulkGenerate()
    window.setTimeout(() => setBulkMessage(null), 1500)
  }

  if (!selectedImage) {
    return (
      <div className="panel p-12 text-center">
        <h3 className="text-sm font-semibold text-ink-900">No image selected</h3>
        <p className="text-[13px] text-ink-600 mt-1">Import images from the library to start editing metadata.</p>
      </div>
    )
  }

  const titleLen = selectedImage.title.length
  const titleOver = titleLen > settings.titleMaxLength

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button onClick={goPrev} disabled={!canPrev} className="btn-secondary px-3 py-2 disabled:opacity-40">
            <ChevronLeft size={16} />
          </button>
          <button onClick={goNext} disabled={!canNext} className="btn-secondary px-3 py-2 disabled:opacity-40">
            <ChevronRight size={16} />
          </button>
          <span className="text-[13px] text-ink-600 ml-2 tabular-nums">
            {currentIndex + 1} of {images.length}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {(bulkMessage || busyMessage) && (
            <span className="text-[12px] text-ink-600 bg-paper-100 border border-paper-300 px-3 py-2 rounded-lg">
              {bulkMessage || busyMessage}
            </span>
          )}
          <button onClick={handleBulkGenerate} className="btn-secondary">
            <Wand2 size={16} />
            Bulk generate metadata
          </button>
          <button onClick={() => onRegenerate(selectedImage.id)} className="btn-secondary">
            <RefreshCw size={16} className={selectedImage.status === 'processing' ? 'animate-spin' : ''} />
            Regenerate
          </button>
          <button
            onClick={() => onRemoveImage(selectedImage.id)}
            className="btn-secondary text-rose-700"
            title="Remove this image from the session (the original file is kept)"
          >
            <Trash2 size={16} />
            Remove image
          </button>
          <button onClick={() => onReject(selectedImage.id)} className="btn-secondary">
            <X size={16} />
            Reject
          </button>
          <button onClick={() => onApprove(selectedImage.id)} className="btn-primary">
            <Check size={16} />
            Approve metadata
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Left: filmstrip */}
        <div className="col-span-2 panel p-3 max-h-[calc(100vh-220px)] overflow-auto">
          <div className="text-[11px] font-semibold tracking-[0.08em] uppercase text-ink-600 px-1 mb-3">Images</div>
          <div className="space-y-2">
            {images.map((img, idx) => {
              const isSelected = img.id === selectedImage.id
              return (
                <div
                  key={img.id}
                  className={`w-full rounded-lg p-1.5 flex items-center gap-1 transition ${
                    isSelected ? 'bg-brand-50 ring-1 ring-brand-300' : 'hover:bg-paper-100'
                  }`}
                >
                  <button
                    onClick={() => onSelectImage(img.id)}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left"
                  >
                    <img src={img.thumbnail} alt={img.filename} className="w-10 h-10 rounded-md object-cover bg-paper-200 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-ink-900 truncate">{idx + 1}. {img.filename}</p>
                      <p className="text-[10px] text-ink-600 capitalize">{img.status}</p>
                    </div>
                  </button>
                  <button
                    onClick={() => onRemoveImage(img.id)}
                    className="p-1 rounded-md text-ink-600/60 hover:text-rose-700 hover:bg-rose-50 shrink-0"
                    aria-label={`Remove ${img.filename}`}
                    title="Remove image from session"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        {/* Center: preview */}
        <div className="col-span-5 panel overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-paper-200 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-ink-900 truncate">{selectedImage.filename}</h2>
                {selectedImage.status === 'error' && <span className="text-[10px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">Needs attention</span>}
              </div>
              <p className="text-[12px] text-ink-600 mt-0.5">
                {selectedImage.width} × {selectedImage.height} px · {(selectedImage.sizeKb / 1024).toFixed(1)} MB
              </p>
            </div>
            <StatusBadge status={selectedImage.status} />
          </div>
          <div className="flex-1 bg-paper-100 p-5 flex items-center justify-center min-h-[420px]">
            <img
              src={selectedImage.thumbnail}
              alt={selectedImage.filename}
              className="max-w-full max-h-[560px] w-auto h-auto rounded-lg shadow-panel object-contain bg-white"
            />
          </div>
          {selectedImage.errorMessage && (
            <div className="px-5 py-4 bg-rose-50 border-t border-rose-100 text-rose-800 text-[13px] flex items-start gap-2">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-medium">Analysis failed</p>
                <p className="text-rose-700 mt-0.5">{selectedImage.errorMessage}</p>
              </div>
            </div>
          )}
        </div>

        {/* Right: metadata form */}
        <div className="col-span-5 space-y-5">
          <div className="panel p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-[15px] font-semibold text-ink-900">Adobe Stock metadata</h3>
                <p className="text-[12px] text-ink-600 mt-0.5">Edit the generated fields before exporting.</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-600 bg-paper-100 px-2.5 py-1.5 rounded-md border border-paper-200">
                <Info size={12} />
                CSV: Filename, Title, Keywords, Category
              </span>
            </div>

            <div className="space-y-5">
              <div>
                <label className="label">Filename</label>
                <div className="flex items-center gap-2">
                  <input value={selectedImage.filename} readOnly className="input bg-paper-50 text-ink-700" />
                  <button
                    className="btn-secondary px-3"
                    onClick={() => navigator.clipboard?.writeText(selectedImage.filename)}
                    title="Copy filename"
                  >
                    <Copy size={15} />
                  </button>
                </div>
                <p className="text-[11px] text-ink-600 mt-1.5">Original filename is preserved and never modified.</p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="label">Title</label>
                  <span className={`text-[11px] tabular-nums ${titleOver ? 'text-rose-600 font-semibold' : 'text-ink-600'}`}>
                    {titleLen}/{settings.titleMaxLength}
                  </span>
                </div>
                <textarea
                  value={selectedImage.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  rows={3}
                  placeholder="Describe the image clearly and accurately..."
                  className={`input resize-none leading-relaxed ${titleOver ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : ''}`}
                />
                <p className="text-[11px] text-ink-600 mt-1.5">Concise, accurate description. Avoid promotional language and dashes.</p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="label">Keywords</label>
                  <span className={`text-[11px] tabular-nums ${
                    selectedImage.keywords.length >= MIN_KEYWORDS && selectedImage.keywords.length <= MAX_KEYWORDS
                      ? 'text-emerald-700 font-medium'
                      : 'text-amber-700 font-medium'
                  }`}>
                    {selectedImage.keywords.length} · {MIN_KEYWORDS}–{MAX_KEYWORDS} allowed
                  </span>
                </div>
                <div className="rounded-lg border border-paper-300 bg-white p-3 min-h-[120px] focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-100 transition">
                  <div className="flex flex-wrap gap-2 mb-2">
                    {selectedImage.keywords.map((kw) => (
                      <span
                        key={kw}
                        className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-md bg-paper-100 border border-paper-200 text-[12px] text-ink-800"
                      >
                        {kw}
                        <button
                          onClick={() => removeKeyword(kw)}
                          className="p-0.5 rounded hover:bg-paper-200 text-ink-600 hover:text-ink-900"
                          aria-label={`Remove ${kw}`}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      value={keywordInput}
                      onChange={(e) => setKeywordInput(e.target.value)}
                      onKeyDown={handleKeywordKeyDown}
                      onBlur={addKeyword}
                      aria-label="Add keyword"
                      placeholder={selectedImage.keywords.length === 0 ? "Add keywords (press Enter or comma)..." : "Add keyword..."}
                      className="flex-1 min-w-[160px] bg-transparent text-sm outline-none placeholder:text-ink-600/50 py-1"
                    />
                    <button onClick={addKeyword} className="text-[12px] font-medium text-brand-700 hover:text-brand-800 inline-flex items-center gap-1 px-2 py-1">
                      <Plus size={13} /> Add
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-ink-600 mt-1.5">
                  Single-word, lowercase keywords. Most relevant first. Between {MIN_KEYWORDS} and {MAX_KEYWORDS} keywords are accepted (AI target: {settings.keywordCount}).
                </p>
              </div>

              <div>
                <label className="label">Category</label>
                <select
                  value={selectedImage.category ?? ''}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="input"
                >
                  <option value="">Select an Adobe Stock category...</option>
                  {ADOBE_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.id} — {cat.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-ink-600 mt-1.5">The numeric category ID is exported to CSV (name is shown for convenience).</p>
              </div>
            </div>
          </div>

          <div className="panel p-5">
            <div className="flex items-center gap-2 mb-3">
              {validation?.isValid ? (
                <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center">
                  <Check size={14} className="text-emerald-700" />
                </div>
              ) : (
                <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center">
                  <AlertTriangle size={14} className="text-amber-700" />
                </div>
              )}
              <div>
                <h4 className="text-sm font-semibold text-ink-900">
                  {validation?.isValid ? 'Metadata is valid' : 'Metadata needs attention'}
                </h4>
                <p className="text-[12px] text-ink-600">
                  {validation?.isValid
                    ? 'This image is ready for CSV export.'
                    : 'Fix the issues below before exporting.'}
                </p>
              </div>
            </div>
            {(validation?.issues.length ?? 0) > 0 && (
              <ul className="space-y-1.5 mb-2">
                {validation!.issues.map((issue) => (
                  <li key={issue} className="text-[12px] text-rose-700 flex items-start gap-2">
                    <span className="w-1 h-1 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                    {issue}
                  </li>
                ))}
              </ul>
            )}
            {(validation?.warnings.length ?? 0) > 0 && (
              <ul className="space-y-1.5">
                {validation!.warnings.map((w) => (
                  <li key={w} className="text-[12px] text-amber-700 flex items-start gap-2">
                    <span className="w-1 h-1 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    {w}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
