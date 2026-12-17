import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  LayoutGrid,
  List,
  FolderUp,
  ImagePlus,
  Copy,
  MoreHorizontal,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react'
import type { ImageItem, ImageStatus } from '@/types'
import { StatusBadge } from '@/components/ui/Badge'

interface ImageLibraryProps {
  images: ImageItem[]
  selectedImageId: string | null
  onSelectImage: (id: string) => void
  onImportImages: () => void
  onImportFolder: () => void
  onRemoveImage: (id: string) => void
  onClearImages: () => void
}

const statusFilters: { value: 'all' | ImageStatus; label: string }[] = [
  { value: 'all', label: 'All images' },
  { value: 'pending', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'ready', label: 'Ready' },
  { value: 'approved', label: 'Approved' },
  { value: 'error', label: 'Error' },
]

export function ImageLibrary({ images, selectedImageId, onSelectImage, onImportImages, onImportFolder, onRemoveImage, onClearImages }: ImageLibraryProps) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ImageStatus>('all')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [confirmClear, setConfirmClear] = useState(false)

  // Duplicate detection: prefer content hash; fall back to dimensions+size.
  const duplicateIds = useMemo(() => {
    const seen = new Map<string, string>()
    const dupes = new Set<string>()
    for (const img of images) {
      const key = img.hash ? `hash:${img.hash}` : `${img.width}x${img.height}-${img.sizeKb}`
      const first = seen.get(key)
      if (first) {
        dupes.add(first)
        dupes.add(img.id)
      } else {
        seen.set(key, img.id)
      }
    }
    return dupes
  }, [images])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return images.filter((img) => {
      const matchesQuery = !q || img.filename.toLowerCase().includes(q) || img.title.toLowerCase().includes(q)
      const matchesStatus = statusFilter === 'all' || img.status === statusFilter
      return matchesQuery && matchesStatus
    })
  }, [images, query, statusFilter])

  const openEditor = (id: string) => {
    onSelectImage(id)
    navigate('/editor')
  }

  return (
    <div className="space-y-5">
      <div className="panel p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[260px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-600/60" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by filename or title..."
              className="input pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={15} className="text-ink-600/70" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ImageStatus)}
              className="input w-auto min-w-[170px] py-2.5"
            >
              {statusFilters.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center rounded-lg border border-paper-300 bg-white p-0.5 ml-auto">
            <button
              onClick={() => setView('grid')}
              className={`p-2 rounded-md transition ${view === 'grid' ? 'bg-paper-100 text-ink-900' : 'text-ink-600 hover:text-ink-900'}`}
              aria-label="Grid view"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              onClick={() => setView('list')}
              className={`p-2 rounded-md transition ${view === 'list' ? 'bg-paper-100 text-ink-900' : 'text-ink-600 hover:text-ink-900'}`}
              aria-label="List view"
            >
              <List size={16} />
            </button>
          </div>
          {images.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2">
                <span className="text-[12px] text-rose-800">
                  Remove all {images.length} image{images.length === 1 ? '' : 's'}?
                </span>
                <button
                  onClick={() => { onClearImages(); setConfirmClear(false) }}
                  className="text-[12px] font-semibold text-rose-700 hover:text-rose-800"
                >
                  Remove all
                </button>
                <button
                  onClick={() => setConfirmClear(false)}
                  className="text-[12px] text-ink-600 hover:text-ink-900"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmClear(true)}
                className="btn-secondary text-rose-700"
                title="Remove all images from this session"
              >
                <Trash2 size={16} />
                Clear library
              </button>
            )
          )}
          <button onClick={onImportImages} className="btn-secondary">
            <ImagePlus size={16} />
            Import images
          </button>
          <button onClick={onImportFolder} className="btn-secondary">
            <FolderUp size={16} />
            Import folder
          </button>
        </div>
        <div className="mt-3 flex items-center gap-4 text-[12px] text-ink-600">
          <span><span className="font-semibold text-ink-900">{filtered.length}</span> shown</span>
          <span className="w-1 h-1 rounded-full bg-paper-300" />
          <span><span className="font-semibold text-ink-900">{images.length}</span> total</span>
          {duplicateIds.size > 0 && (
            <>
              <span className="w-1 h-1 rounded-full bg-paper-300" />
              <span className="inline-flex items-center gap-1.5 text-amber-700">
                <Copy size={12} />
                {duplicateIds.size} possible duplicates flagged
              </span>
            </>
          )}
        </div>
      </div>

      {view === 'grid' ? (
        <div className="grid grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
          {filtered.map((img) => {
            const selected = img.id === selectedImageId
            const isDuplicate = duplicateIds.has(img.id)
            return (
              <div
                key={img.id}
                role="button"
                tabIndex={0}
                aria-label={img.filename}
                onClick={() => onSelectImage(img.id)}
                onDoubleClick={() => openEditor(img.id)}
                onKeyDown={(e) => { if (e.key === 'Enter') openEditor(img.id) }}
                className={`panel overflow-hidden text-left group cursor-pointer transition-all ${
                  selected ? 'ring-2 ring-brand-500 border-brand-300' : 'hover:shadow-panel hover:-translate-y-[1px]'
                }`}
              >
                <div className="relative aspect-[4/3] bg-paper-200 overflow-hidden">
                  <img
                    src={img.thumbnail}
                    alt={img.filename}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    loading="lazy"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    {isDuplicate && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-950/75 text-amber-100 text-[10px] font-semibold backdrop-blur-sm">
                        <Copy size={10} /> Duplicate
                      </span>
                    )}
                  </div>
                  <div className="absolute top-3 right-3">
                    <span className="inline-flex items-center px-2 py-1 rounded-md bg-ink-950/65 text-white text-[10px] font-medium backdrop-blur-sm">
                      {img.width} × {img.height}
                    </span>
                  </div>
                  {img.status === 'processing' && (
                    <div className="absolute inset-0 bg-ink-950/20 flex items-end">
                      <div className="w-full h-1 bg-white/30">
                        <div className="h-full w-1/2 bg-brand-500 animate-pulse rounded-r-full" />
                      </div>
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink-900 truncate" title={img.filename}>{img.filename}</p>
                      <p className="text-[12px] text-ink-600 mt-0.5">{(img.sizeKb / 1024).toFixed(1)} MB · JPG</p>
                    </div>
                    <button
                      className="p-1.5 -mr-1 -mt-1 rounded-md text-ink-600/60 hover:text-ink-900 hover:bg-paper-100"
                      onClick={(e) => { e.stopPropagation(); openEditor(img.id) }}
                      aria-label="Open in editor"
                      title="Open in editor"
                    >
                      <MoreHorizontal size={16} />
                    </button>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <StatusBadge status={img.status} />
                    <div className="flex items-center gap-2">
                      {img.keywords.length > 0 && (
                        <span className="text-[11px] text-ink-600 tabular-nums">{img.keywords.length} keywords</span>
                      )}
                      <button
                        onClick={(e) => { e.stopPropagation(); onRemoveImage(img.id) }}
                        className="p-1.5 rounded-md text-ink-600/60 hover:text-rose-700 hover:bg-rose-50"
                        aria-label={`Remove ${img.filename}`}
                        title="Remove image from session"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="panel overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-paper-200 bg-paper-50/70 text-left">
                <th className="px-5 py-3 text-[11px] font-semibold tracking-[0.08em] uppercase text-ink-600">Image</th>
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.08em] uppercase text-ink-600">Dimensions</th>
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.08em] uppercase text-ink-600">Size</th>
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.08em] uppercase text-ink-600">Status</th>
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.08em] uppercase text-ink-600">Keywords</th>
                <th className="px-4 py-3 text-[11px] font-semibold tracking-[0.08em] uppercase text-ink-600">Category</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-paper-200">
              {filtered.map((img) => {
                const isDuplicate = duplicateIds.has(img.id)
                return (
                  <tr
                    key={img.id}
                    onClick={() => onSelectImage(img.id)}
                    onDoubleClick={() => openEditor(img.id)}
                    className={`cursor-pointer hover:bg-paper-50 ${selectedImageId === img.id ? 'bg-brand-50/40' : ''}`}
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <img src={img.thumbnail} alt={img.filename} className="w-10 h-10 rounded-md object-cover bg-paper-200 border border-paper-200" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-ink-900 truncate">{img.filename}</span>
                            {isDuplicate && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">Duplicate</span>}
                          </div>
                          <p className="text-[12px] text-ink-600 truncate max-w-[340px]">{img.title || '—'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-700 tabular-nums">{img.width} × {img.height}</td>
                    <td className="px-4 py-3 text-ink-700 tabular-nums">{(img.sizeKb / 1024).toFixed(1)} MB</td>
                    <td className="px-4 py-3"><StatusBadge status={img.status} /></td>
                    <td className="px-4 py-3 text-ink-700 tabular-nums">{img.keywords.length > 0 ? img.keywords.length : '—'}</td>
                    <td className="px-4 py-3 text-ink-700">{img.category ? `${img.category} · ${img.categoryName}` : '—'}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-3">
                        <button onClick={(e) => { e.stopPropagation(); openEditor(img.id); }} className="text-brand-700 hover:text-brand-800 font-medium text-[13px]">
                          Edit
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); onRemoveImage(img.id) }}
                          className="p-1.5 rounded-md text-ink-600/60 hover:text-rose-700 hover:bg-rose-50"
                          aria-label={`Remove ${img.filename}`}
                          title="Remove image from session"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length === 0 && (
        <div className="panel p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-paper-100 flex items-center justify-center mx-auto mb-4">
            {images.length === 0
              ? <ImagePlus size={20} className="text-ink-600/60" />
              : <Search size={20} className="text-ink-600/60" />}
          </div>
          {images.length === 0 ? (
            <>
              <h3 className="text-sm font-semibold text-ink-900">No images in the library</h3>
              <p className="text-[13px] text-ink-600 mt-1">
                Import images or a folder to get started. Removing images only clears this session; original files stay on disk.
              </p>
              <button onClick={onImportImages} className="btn-primary mt-4 inline-flex">
                <ImagePlus size={16} />
                Import images
              </button>
            </>
          ) : (
            <>
              <h3 className="text-sm font-semibold text-ink-900">No images match your filters</h3>
              <p className="text-[13px] text-ink-600 mt-1">Try a different search term or status filter.</p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
