import { dialog } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import sharp from 'sharp'
import type { ImageItem } from '../types'

const SUPPORTED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.tif', '.tiff'])

function isSupportedImage(filePath: string): boolean {
  return SUPPORTED_EXTENSIONS.has(path.extname(filePath).toLowerCase())
}

async function walkDirectory(dir: string): Promise<string[]> {
  const entries = await fs.promises.readdir(dir, { withFileTypes: true })
  const results: string[] = []
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      // Skip hidden/system folders
      if (entry.name.startsWith('.')) continue
      results.push(...(await walkDirectory(full)))
    } else if (entry.isFile() && isSupportedImage(full)) {
      results.push(full)
    }
  }
  return results
}

async function hashFile(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256')
    const stream = fs.createReadStream(filePath)
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('error', reject)
    stream.on('end', () => resolve(hash.digest('hex')))
  })
}

async function makeThumbnailDataUrl(filePath: string): Promise<string> {
  const buffer = await sharp(filePath)
    .rotate()
    .resize({ width: 720, height: 720, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 78 })
    .toBuffer()
  return `data:image/jpeg;base64,${buffer.toString('base64')}`
}

export async function selectImageFiles(): Promise<string[]> {
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'tif', 'tiff'] },
    ],
  })
  if (result.canceled) return []
  return result.filePaths.filter(isSupportedImage)
}

export async function selectImageFolder(): Promise<string[]> {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory'],
  })
  if (result.canceled) return []
  const files = await walkDirectory(result.filePaths[0])
  files.sort((a, b) => a.localeCompare(b))
  return files
}

export async function scanImages(filePaths: string[], existingHashes: string[] = []): Promise<ImageItem[]> {
  const seenHashes = new Set(existingHashes)
  const items: ImageItem[] = []

  for (const filePath of filePaths) {
    try {
      if (!isSupportedImage(filePath)) continue
      const stat = await fs.promises.stat(filePath)
      if (!stat.isFile()) continue

      const [meta, hash, thumbnail] = await Promise.all([
        sharp(filePath).metadata(),
        hashFile(filePath),
        makeThumbnailDataUrl(filePath),
      ])

      const width = meta.width ?? 0
      const height = meta.height ?? 0
      const filename = path.basename(filePath)
      const isDuplicate = seenHashes.has(hash)
      seenHashes.add(hash)

      items.push({
        id: crypto.randomUUID(),
        filename,
        path: filePath,
        thumbnail,
        width,
        height,
        sizeKb: Math.max(1, Math.round(stat.size / 1024)),
        status: 'pending',
        title: '',
        keywords: [],
        category: null,
        categoryName: '',
        hash,
        errorMessage: undefined,
      })
    } catch (err) {
      const filename = path.basename(filePath)
      items.push({
        id: crypto.randomUUID(),
        filename,
        path: filePath,
        thumbnail: '',
        width: 0,
        height: 0,
        sizeKb: 0,
        status: 'error',
        title: '',
        keywords: [],
        category: null,
        categoryName: '',
        errorMessage: err instanceof Error ? err.message : 'Failed to read image file.',
      })
    }
  }

  return items
}

export function getDuplicateIds(items: ImageItem[]): Set<string> {
  const seen = new Map<string, string>()
  const dupes = new Set<string>()
  for (const item of items) {
    const key = item.hash || `${item.width}x${item.height}-${item.sizeKb}-${item.filename}`
    const first = seen.get(key)
    if (first) {
      dupes.add(first)
      dupes.add(item.id)
    } else {
      seen.set(key, item.id)
    }
  }
  return dupes
}
