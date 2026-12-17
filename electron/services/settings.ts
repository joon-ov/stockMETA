import { app } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import type { AppSettings } from '../types'

const DEFAULT_SETTINGS: AppSettings = {
  ollamaUrl: 'http://localhost:11434',
  model: 'qwen2.5vl:7b',
  autoGenerateOnImport: true,
  titleMaxLength: 200,
  keywordCount: 26,
}

function settingsPath(): string {
  return path.join(app.getPath('userData'), 'settings.json')
}

export function getDefaultSettings(): AppSettings {
  return { ...DEFAULT_SETTINGS }
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await fs.promises.readFile(settingsPath(), 'utf8')
    const parsed = JSON.parse(raw) as Partial<AppSettings>
    return { ...DEFAULT_SETTINGS, ...parsed }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export async function saveSettings(settings: AppSettings): Promise<AppSettings> {
  const merged: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...settings,
    ollamaUrl: String(settings.ollamaUrl || DEFAULT_SETTINGS.ollamaUrl).trim().replace(/\/+$/, ''),
    model: String(settings.model || DEFAULT_SETTINGS.model).trim(),
    titleMaxLength: Math.min(200, Math.max(50, Number(settings.titleMaxLength) || 200)),
    keywordCount: Math.min(49, Math.max(26, Number(settings.keywordCount) || 26)),
  }
  await fs.promises.mkdir(path.dirname(settingsPath()), { recursive: true })
  await fs.promises.writeFile(settingsPath(), JSON.stringify(merged, null, 2), 'utf8')
  return merged
}
