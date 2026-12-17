import { test, expect, _electron as electron } from '@playwright/test'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')

test('reports Ollama connection failure and blocks invalid CSV export', async () => {
  const mainPath = path.join(root, 'dist-electron', 'main.js')
  const distIndex = path.join(root, 'dist', 'index.html')
  test.skip(!fs.existsSync(mainPath) || !fs.existsSync(distIndex), 'Build artifacts missing (run npm run build first)')

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stockmeta-err-'))
  const userData = path.join(tmp, 'user-data')
  const imagePath = path.join(tmp, 'empty-metadata.jpg')
  fs.mkdirSync(userData, { recursive: true })
  fs.writeFileSync(
    path.join(userData, 'settings.json'),
    JSON.stringify({
      ollamaUrl: 'http://localhost:11434',
      model: 'qwen3-vl:8b',
      autoGenerateOnImport: false,
      titleMaxLength: 200,
      keywordCount: 26,
    }, null, 2),
  )
  await sharp({
    create: { width: 640, height: 480, channels: 3, background: { r: 120, g: 120, b: 120 } },
  }).jpeg().toFile(imagePath)

  const app = await electron.launch({
    args: [mainPath],
    env: { ...process.env, STOCKMETA_USER_DATA_DIR: userData },
  })

  try {
    const page = await app.firstWindow()
    await page.waitForLoadState('domcontentloaded')
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible({ timeout: 15_000 })

    // Settings: a dead port must surface a connection failure, not crash.
    await page.getByRole('link', { name: 'Settings' }).click()
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
    await page.getByLabel('Ollama URL').fill('http://127.0.0.1:9')
    await page.getByRole('button', { name: 'Test connection' }).click()
    await expect(page.getByText('Connection failed')).toBeVisible({ timeout: 15_000 })

    // Import an image with no metadata.
    await page.getByRole('link', { name: 'Dashboard' }).click()
    await app.evaluate(({ dialog }, filePath) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(dialog as any).showOpenDialog = async () => ({ canceled: false, filePaths: [filePath] })
    }, imagePath)
    await page.getByRole('button', { name: 'Import images' }).click()
    await expect(page.getByText('empty-metadata.jpg').first()).toBeVisible({ timeout: 15_000 })

    // The editor must flag the missing metadata.
    await page.getByRole('link', { name: 'Metadata Editor' }).click()
    await expect(page.getByRole('heading', { name: 'empty-metadata.jpg' })).toBeVisible()
    await expect(page.getByText('Metadata needs attention')).toBeVisible()
    await expect(page.getByText('Title is required.')).toBeVisible()
    await expect(page.getByText('At least 26 keywords required (currently 0).')).toBeVisible()
    await expect(page.getByText('Category is required.')).toBeVisible()

    // Export must remain blocked while nothing is valid.
    await page.getByRole('link', { name: 'CSV Export' }).click()
    await expect(page.getByRole('heading', { name: 'CSV Export' })).toBeVisible()
    await expect(page.getByText('No images available for export.', { exact: false })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Export Adobe Stock CSV' })).toBeDisabled()
  } finally {
    await app.close()
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})
