import type { AppSettings, GeneratedMetadata } from '../types'

export const ADOBE_CATEGORIES: { id: number; name: string }[] = [
  { id: 1, name: 'Animals' },
  { id: 2, name: 'Buildings and Architecture' },
  { id: 3, name: 'Business' },
  { id: 4, name: 'Drinks' },
  { id: 5, name: 'The Environment' },
  { id: 6, name: 'States of Mind' },
  { id: 7, name: 'Food' },
  { id: 8, name: 'Graphic Resources' },
  { id: 9, name: 'Hobbies and Leisure' },
  { id: 10, name: 'Industry' },
  { id: 11, name: 'Landscape' },
  { id: 12, name: 'Lifestyle' },
  { id: 13, name: 'People' },
  { id: 14, name: 'Plants and Flowers' },
  { id: 15, name: 'Culture and Religion' },
  { id: 16, name: 'Science' },
  { id: 17, name: 'Social Issues' },
  { id: 18, name: 'Sports' },
  { id: 19, name: 'Technology' },
  { id: 20, name: 'Transport' },
  { id: 21, name: 'Travel' },
]

const CATEGORY_BY_ID = new Map(ADOBE_CATEGORIES.map((c) => [c.id, c.name]))

export const MIN_KEYWORDS = 26
export const MAX_KEYWORDS = 49

export function getCategoryName(id: number | null | undefined): string {
  if (!id) return ''
  return CATEGORY_BY_ID.get(id) ?? ''
}

function cleanTitle(raw: unknown, maxLength: number): string {
  let title = String(raw ?? '').replace(/\s+/g, ' ').trim()
  // Remove dashes (spec says avoid using dashes in titles)
  title = title.replace(/[–—−-]+/g, ' ').replace(/\s+/g, ' ').trim()
  // Remove surrounding quotes
  title = title.replace(/^["']+|["']+$/g, '').trim()
  if (title.length > maxLength) {
    // Trim at word boundary when possible
    const cut = title.slice(0, maxLength)
    const lastSpace = cut.lastIndexOf(' ')
    title = (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trim()
  }
  return title
}

function cleanKeywordToken(raw: string): string[] {
  // Lowercase, remove diacritics-ish punctuation except letters/numbers, split on non-alphanum.
  const lowered = raw.toLowerCase().trim()
  const tokens = lowered
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/g)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && t.length <= 30)
  return tokens
}

function cleanKeywords(raw: unknown, targetCount: number): string[] {
  const input = Array.isArray(raw)
    ? raw.map((v) => String(v))
    : String(raw ?? '').split(',')

  const seen = new Set<string>()
  const out: string[] = []

  for (const item of input) {
    for (const token of cleanKeywordToken(item)) {
      if (seen.has(token)) continue
      seen.add(token)
      out.push(token)
      if (out.length >= Math.max(targetCount, 49)) break
    }
    if (out.length >= Math.max(targetCount, 49)) break
  }

  // Collect at most the Adobe Stock maximum, then honour the configured target.
  if (out.length > targetCount) return out.slice(0, targetCount)
  return out
}

function cleanCategory(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const id = Math.round(raw)
    return CATEGORY_BY_ID.has(id) ? id : null
  }
  const str = String(raw ?? '').trim().toLowerCase()
  if (!str) return null
  // Try numeric string
  const num = Number(str)
  if (Number.isFinite(num)) {
    const id = Math.round(num)
    return CATEGORY_BY_ID.has(id) ? id : null
  }
  // Try name match
  const byName = ADOBE_CATEGORIES.find((c) => c.name.toLowerCase() === str)
  if (byName) return byName.id
  const partial = ADOBE_CATEGORIES.find((c) => str.includes(c.name.toLowerCase()) || c.name.toLowerCase().includes(str))
  return partial?.id ?? null
}

export function normalizeGeneratedMetadata(raw: unknown, settings: AppSettings): GeneratedMetadata {
  const obj = (raw && typeof raw === 'object') ? (raw as Record<string, unknown>) : {}
  const title = cleanTitle(obj.title ?? obj.Title ?? '', settings.titleMaxLength)
  const keywordTarget = Math.min(MAX_KEYWORDS, Math.max(MIN_KEYWORDS, Number(settings.keywordCount) || MIN_KEYWORDS))
  const keywords = cleanKeywords(obj.keywords ?? obj.Keywords ?? obj.tags ?? [], keywordTarget)
  const category = cleanCategory(obj.category ?? obj.Category ?? obj.categoryId ?? null)
  return {
    title,
    keywords,
    category,
    categoryName: getCategoryName(category),
  }
}

export function validateMetadata(meta: { title: string; keywords: string[]; category: number | null }, settings: AppSettings): string[] {
  const issues: string[] = []
  const title = meta.title.trim()
  if (!title) issues.push('Title is required.')
  if (title.length > settings.titleMaxLength) issues.push(`Title exceeds ${settings.titleMaxLength} characters.`)
  if (/[-–—−]/.test(title)) issues.push('Title contains a dash.')
  if (meta.keywords.length < MIN_KEYWORDS) issues.push(`At least ${MIN_KEYWORDS} keywords required (currently ${meta.keywords.length}).`)
  if (meta.keywords.length > MAX_KEYWORDS) issues.push(`Adobe Stock allows a maximum of ${MAX_KEYWORDS} keywords (currently ${meta.keywords.length}).`)
  if (meta.keywords.some((k) => k !== k.toLowerCase())) issues.push('Keywords must be lowercase.')
  if (meta.keywords.some((k) => /\s/.test(k))) issues.push('Keywords must be single words.')
  if (new Set(meta.keywords).size !== meta.keywords.length) issues.push('Keywords contain duplicates.')
  if (!meta.category || !CATEGORY_BY_ID.has(meta.category)) issues.push('Valid numeric category is required.')
  return issues
}
