import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import type { AppSettings, GeneratedMetadata, OllamaTestResult } from '../types'
import { ADOBE_CATEGORIES, MAX_KEYWORDS, normalizeGeneratedMetadata } from './metadata'

interface OllamaChatResponse {
  message?: {
    content?: string
    thinking?: string
  }
  error?: string
  done_reason?: string
  prompt_eval_count?: number
  eval_count?: number
}

export async function testOllamaConnection(ollamaUrl: string): Promise<OllamaTestResult> {
  const base = ollamaUrl.replace(/\/+$/, '')
  try {
    const res = await fetch(`${base}/api/tags`, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) {
      return { ok: false, models: [], error: `Ollama responded with HTTP ${res.status}.` }
    }
    const data = (await res.json()) as { models?: Array<{ name?: string; model?: string }> }
    const models = (data.models ?? [])
      .map((m) => m.name || m.model || '')
      .filter(Boolean)
    return { ok: true, models, message: `Connected to Ollama. ${models.length} model(s) available.` }
  } catch (err) {
    return {
      ok: false,
      models: [],
      error: err instanceof Error ? err.message : 'Could not connect to Ollama.',
    }
  }
}

async function imageToBase64(filePath: string): Promise<string> {
  // Resize for analysis to keep request size reasonable while preserving detail.
  const buffer = await sharp(filePath)
    .rotate()
    .resize({ width: 1280, height: 1280, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 88 })
    .toBuffer()
  return buffer.toString('base64')
}

function buildPrompt(settings: AppSettings): string {
  const categoryList = ADOBE_CATEGORIES.map((c) => `${c.id}=${c.name}`).join(', ')
  // Ask for a small buffer above the target. Models often undershoot, and the
  // normalizer trims the result back down to the configured target.
  const requestedKeywords = Math.min(MAX_KEYWORDS, settings.keywordCount + 8)
  return [
    'You are generating Adobe Stock metadata for an image.',
    'Analyze the image carefully and return ONLY valid JSON with this exact shape:',
    '{"title":"...","keywords":["..."],"category":1}',
    '',
    'Rules:',
    `- title: concise, accurate description of the actual image content. Max ${settings.titleMaxLength} characters. No promotional language. No dashes. No unsupported claims.`,
    `- keywords: exactly ${requestedKeywords} relevant single-word keywords. All lowercase. No duplicates. No multi-word phrases. Comma-separated in meaning but return as a JSON array. Most relevant first.`,
    '- category: one numeric Adobe Stock category ID from this list:',
    categoryList,
    '',
    'Return JSON only. No markdown, no explanation.',
  ].join('\n')
}

function extractJsonObject(text: string): unknown {
  const trimmed = text.trim()
  // Try direct parse first
  try {
    return JSON.parse(trimmed)
  } catch {
    // Try to extract JSON block
    const match = trimmed.match(/\{[\s\S]*\}/)
    if (match) return JSON.parse(match[0])
    throw new Error('Model response was not valid JSON.')
  }
}

export async function analyzeImageWithOllama(
  filePath: string,
  settings: AppSettings,
): Promise<GeneratedMetadata> {
  const base = settings.ollamaUrl.replace(/\/+$/, '')
  const imageBase64 = await imageToBase64(filePath)

  const body = {
    model: settings.model,
    stream: false,
    format: 'json',
    // Harmless for non-thinking models; disables reasoning where supported.
    think: false,
    messages: [
      {
        role: 'user',
        content: buildPrompt(settings),
        images: [imageBase64],
      },
    ],
    options: {
      temperature: 0.2,
      top_p: 0.9,
    },
  }

  const res = await fetch(`${base}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(180000),
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Ollama request failed (HTTP ${res.status}). ${text.slice(0, 300)}`.trim())
  }

  const data = (await res.json()) as OllamaChatResponse
  if (data.error) throw new Error(data.error)
  const content = data.message?.content?.trim()
  if (!content) {
    if (data.done_reason === 'length') {
      const used = (data.prompt_eval_count ?? 0) + (data.eval_count ?? 0)
      throw new Error(
        `Ollama ran out of context after ~${used || 'many'} tokens before returning JSON. ` +
        'This usually means the selected model spends its context on internal reasoning. ' +
        'Use a non-thinking vision model such as qwen2.5vl:7b.',
      )
    }
    throw new Error('Ollama returned an empty response.')
  }

  const parsed = extractJsonObject(content)
  return normalizeGeneratedMetadata(parsed, settings)
}
