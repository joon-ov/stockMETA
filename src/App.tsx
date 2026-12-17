import { useEffect, useMemo, useState, useCallback, useRef } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { Dashboard } from '@/pages/Dashboard'
import { ImageLibrary } from '@/pages/ImageLibrary'
import { MetadataEditor } from '@/pages/MetadataEditor'
import { CsvExport } from '@/pages/CsvExport'
import { Settings } from '@/pages/Settings'
import { mockImages } from '@/data/mockData'
import type { ImageItem } from '@/types'
import { getApi, isDesktop } from '@/lib/api'
import type { CsvExportResult } from '@/lib/api'

export interface AppSettings {
  ollamaUrl: string
  model: string
  autoGenerateOnImport: boolean
  titleMaxLength: number
  keywordCount: number
}

const defaultSettings: AppSettings = {
  ollamaUrl: 'http://localhost:11434',
  model: 'qwen2.5vl:7b',
  autoGenerateOnImport: true,
  titleMaxLength: 200,
  keywordCount: 26,
}

export default function App() {
  const desktop = isDesktop()
  const [images, setImages] = useState<ImageItem[]>(desktop ? [] : mockImages)
  const [selectedImageId, setSelectedImageId] = useState<string | null>(desktop ? null : (mockImages[0]?.id ?? null))
  const [settings, setSettings] = useState<AppSettings>(defaultSettings)
  const [busyMessage, setBusyMessage] = useState<string | null>(null)
  const imagesRef = useRef<ImageItem[]>(images)
  useEffect(() => { imagesRef.current = images }, [images])

  const selectedImage = useMemo(
    () => images.find((img) => img.id === selectedImageId) ?? images[0] ?? null,
    [images, selectedImageId],
  )

  useEffect(() => {
    const api = getApi()
    if (!api) return
    api.getSettings().then((s) => setSettings(s)).catch(() => {/* keep defaults */})
  }, [])

  const updateImage = useCallback((id: string, patch: Partial<ImageItem>) => {
    setImages((prev) => prev.map((img) => (img.id === id ? { ...img, ...patch } : img)))
  }, [])

  const approveImage = (id: string) => updateImage(id, { status: 'approved' })
  const rejectToReady = (id: string) => updateImage(id, { status: 'ready' })

  // Removal only affects the in-session renderer list. Source files on disk are
  // never modified, so images can always be re-imported later.
  const removeImage = useCallback((id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id))
    setSelectedImageId((current) => {
      if (current !== id) return current
      const remaining = imagesRef.current.filter((img) => img.id !== id)
      return remaining[0]?.id ?? null
    })
  }, [])

  const removeImages = useCallback((ids: string[]) => {
    if (ids.length === 0) return
    const removed = new Set(ids)
    setImages((prev) => prev.filter((img) => !removed.has(img.id)))
    setSelectedImageId((current) => {
      if (!current || !removed.has(current)) return current
      const remaining = imagesRef.current.filter((img) => !removed.has(img.id))
      return remaining[0]?.id ?? null
    })
  }, [])

  const clearImages = useCallback(() => {
    setImages([])
    setSelectedImageId(null)
    setBusyMessage(null)
  }, [])

  const runAnalysis = useCallback(async (ids: string[]) => {
    const api = getApi()
    if (!api) {
      // Mock fallback
      for (const id of ids) {
        setImages((prev) => prev.map((img) => img.id === id ? { ...img, status: 'processing', errorMessage: undefined } : img))
        await new Promise((r) => setTimeout(r, 800))
        setImages((prev) => prev.map((img) => {
          if (img.id !== id) return img
          const hasMeta = img.title.trim().length > 0
          return {
            ...img,
            status: 'ready',
            title: hasMeta ? img.title : 'Generated title will appear here after backend integration',
            keywords: hasMeta ? img.keywords : [],
            category: hasMeta ? img.category : null,
            categoryName: hasMeta ? img.categoryName : '',
          }
        }))
      }
      return
    }

    // Real analysis: process sequentially to avoid overloading the local model.
    for (const id of ids) {
      const target = imagesRef.current.find((i) => i.id === id)
      if (!target) continue
      setImages((prev) => prev.map((img) => img.id === id ? { ...img, status: 'processing', errorMessage: undefined } : img))
      try {
        const meta = await api.analyzeImage({ filePath: target.path, settings })
        setImages((prev) => prev.map((img) => img.id === id ? {
          ...img,
          ...meta,
          status: 'ready',
          errorMessage: undefined,
        } : img))
      } catch (err) {
        setImages((prev) => prev.map((img) => img.id === id ? {
          ...img,
          status: 'error',
          errorMessage: err instanceof Error ? err.message : 'Failed to analyze image.',
        } : img))
      }
    }
  }, [settings])

  const regenerate = async (id: string) => {
    await runAnalysis([id])
  }

  const bulkGenerate = async () => {
    const targets = images.filter((i) => i.status === 'pending' || i.status === 'error').map((i) => i.id)
    if (targets.length === 0) {
      setBusyMessage('No pending or failed images to process.')
      window.setTimeout(() => setBusyMessage(null), 2500)
      return
    }
    setBusyMessage(`Generating metadata for ${targets.length} image${targets.length === 1 ? '' : 's'}...`)
    await runAnalysis(targets)
    setBusyMessage(null)
  }

  const addScannedImages = useCallback(async (filePaths: string[]) => {
    const api = getApi()
    if (!api) {
      // Mock fallback
      const nextNum = images.length + 1
      const newImage: ImageItem = {
        id: String(Date.now()),
        filename: `new-import-${nextNum}.jpg`,
        path: `~/Pictures/StockMeta/new-import-${nextNum}.jpg`,
        thumbnail: `https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=800&q=80&auto=format&fit=crop`,
        width: 4000,
        height: 2667,
        sizeKb: 3200,
        status: 'pending',
        title: '',
        keywords: [],
        category: null,
        categoryName: '',
      }
      setImages((prev) => [newImage, ...prev])
      setSelectedImageId(newImage.id)
      return
    }
    const existingPaths = new Set(imagesRef.current.map((i) => i.path))
    const freshPaths = filePaths.filter((p) => !existingPaths.has(p))
    if (freshPaths.length === 0) {
      setBusyMessage(filePaths.length > 0 ? 'Selected images are already imported.' : null)
      if (filePaths.length > 0) window.setTimeout(() => setBusyMessage(null), 2000)
      return
    }
    setBusyMessage(`Scanning ${freshPaths.length} image${freshPaths.length === 1 ? '' : 's'}...`)
    try {
      const existingHashes = imagesRef.current.map((i) => i.hash).filter((h): h is string => Boolean(h))
      const scanned = await api.scanImages(freshPaths, existingHashes)
      if (scanned.length === 0) {
        setBusyMessage('No supported images found.')
        window.setTimeout(() => setBusyMessage(null), 2500)
        return
      }
      setImages((prev) => [...scanned, ...prev])
      setSelectedImageId(scanned[0].id)
      setBusyMessage(null)

      if (settings.autoGenerateOnImport) {
        const ids = scanned.filter((i) => i.status === 'pending').map((i) => i.id)
        if (ids.length > 0) {
          setBusyMessage(`Analyzing ${ids.length} image${ids.length === 1 ? '' : 's'}...`)
          await runAnalysis(ids)
          setBusyMessage(null)
        }
      }
    } catch (err) {
      setBusyMessage(err instanceof Error ? err.message : 'Failed to scan images.')
      window.setTimeout(() => setBusyMessage(null), 3500)
    }
  }, [settings, runAnalysis])

  const importImages = async () => {
    const api = getApi()
    if (!api) { await addScannedImages([]); return }
    const paths = await api.selectImages()
    await addScannedImages(paths)
  }

  const importFolder = async () => {
    const api = getApi()
    if (!api) { await addScannedImages([]); return }
    const paths = await api.selectFolder()
    await addScannedImages(paths)
  }

  const saveSettings = async (next: AppSettings) => {
    const api = getApi()
    if (!api) { setSettings(next); return }
    const saved = await api.saveSettings(next)
    setSettings(saved)
  }

  const exportCsv = async (rows: { filename: string; title: string; keywords: string[]; category: number | null }[]): Promise<CsvExportResult> => {
    const api = getApi()
    if (!api) {
      return { canceled: false, error: 'CSV export is available in the desktop app (Phase 2 build).' }
    }
    return api.exportCsv({ rows, settings })
  }

  return (
    <Routes>
      <Route
        element={
          <AppLayout
            images={images}
            busyMessage={busyMessage}
            onImportImages={importImages}
            onImportFolder={importFolder}
          />
        }
      >
        <Route path="/" element={<Dashboard images={images} onSelectImage={setSelectedImageId} />} />
        <Route
          path="/library"
          element={
            <ImageLibrary
              images={images}
              selectedImageId={selectedImageId}
              onSelectImage={setSelectedImageId}
              onImportImages={importImages}
              onImportFolder={importFolder}
              onRemoveImage={removeImage}
              onClearImages={clearImages}
            />
          }
        />
        <Route
          path="/editor"
          element={
            <MetadataEditor
              images={images}
              selectedImage={selectedImage}
              onSelectImage={setSelectedImageId}
              onUpdateImage={updateImage}
              onApprove={approveImage}
              onReject={rejectToReady}
              onRegenerate={regenerate}
              onBulkGenerate={bulkGenerate}
              onRemoveImage={removeImage}
              busyMessage={busyMessage}
              settings={settings}
            />
          }
        />
        <Route
          path="/export"
          element={
            <CsvExport
              images={images}
              settings={settings}
              onExport={exportCsv}
              onRemoveImage={removeImage}
              onRemoveImages={removeImages}
            />
          }
        />
        <Route
          path="/settings"
          element={<Settings settings={settings} onSave={saveSettings} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
