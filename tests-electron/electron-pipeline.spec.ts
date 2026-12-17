import { test, expect, _electron as electron } from '@playwright/test'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')

async function makeFixtureImage(filePath: string): Promise<void> {
  await sharp({
    create: { width: 800, height: 600, channels: 3, background: { r: 32, g: 96, b: 160 } },
  }).jpeg({ quality: 90 }).toFile(filePath)
}

test('import -> edit metadata -> validate -> export CSV', async () => {
  const mainPath = path.join(root, 'dist-electron', 'main.js')
  const distIndex = path.join(root, 'dist', 'index.html')
  test.skip(!fs.existsSync(mainPath) || !fs.existsSync(distIndex), 'Build artifacts missing (run npm run build first)')

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stockmeta-e2e-'))
  const userData = path.join(tmp, 'user-data')
  const imagePath = path.join(tmp, 'test-shape.jpg')
  const csvPath = path.join(tmp, 'export.csv')
  fs.mkdirSync(userData, { recursive: true })
  fs.writeFileSync(
    path.join(userData, 'settings.json'),
    JSON.stringify({
      ollamaUrl: 'http://localhost:11434',
      model: 'qwen3-vl:8b',
      autoGenerateOnImport: false,
      titleMaxLength: 200,
      keywordCount: 30,
    }, null, 2),
  )
  await makeFixtureImage(imagePath)

  const app = await electron.launch({
    args: [mainPath],
    env: { ...process.env, STOCKMETA_USER_DATA_DIR: userData },
  })

  try {
    const page = await app.firstWindow()
    await page.waitForLoadState('domcontentloaded')
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible({ timeout: 15_000 })

    // Mock native import dialog to return our fixture image.
    await app.evaluate(({ dialog }, filePath) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(dialog as any).showOpenDialog = async () => ({ canceled: false, filePaths: [filePath] })
    }, imagePath)

    await page.getByRole('button', { name: 'Import images' }).click()
    await expect(page.getByText('test-shape.jpg').first()).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText('800 × 600').first()).toBeVisible()

    // Go to the editor and fill metadata.
    await page.getByRole('link', { name: 'Metadata Editor' }).click()
    await expect(page.getByRole('heading', { name: 'test-shape.jpg' })).toBeVisible()

    const title = 'Bright "blue" abstract background, soft studio gradient'
    await page.getByPlaceholder('Describe the image clearly and accurately...').fill(title)

    const keywords = Array.from({ length: 30 }, (_, i) => `kw${i + 1}`)
    const keywordInput = page.getByLabel('Add keyword')
    await keywordInput.fill(keywords.join(', '))
    await keywordInput.press('Enter')
    await expect(page.getByText('30 · 26–49 allowed')).toBeVisible()

    await page.getByRole('combobox').selectOption('11')
    await expect(page.getByText('Metadata is valid')).toBeVisible()

    await page.getByRole('button', { name: 'Approve metadata' }).click()
    await expect(page.getByText('Approved').first()).toBeVisible()

    // Export CSV with a mocked save dialog.
    await page.getByRole('link', { name: 'CSV Export' }).click()
    await expect(page.getByRole('heading', { name: 'CSV Export' })).toBeVisible()
    await expect(page.getByText('1 valid row will be exported.')).toBeVisible()

    await app.evaluate(({ dialog }, target) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(dialog as any).showSaveDialog = async () => ({ canceled: false, filePath: target })
    }, csvPath)

    await page.getByRole('button', { name: 'Export Adobe Stock CSV' }).click()
    await expect(page.getByText(/Exported 1 row/)).toBeVisible({ timeout: 15_000 })

    const csv = fs.readFileSync(csvPath, 'utf8')
    const escapedTitle = `"${title.replace(/"/g, '""')}"`
    const expected = [
      'Filename,Title,Keywords,Category',
      `test-shape.jpg,${escapedTitle},"${keywords.join(', ')}",11`,
    ].join('\n') + '\n'
    expect(csv).toBe(expected)

    // Remove the exported image so the same file is not included in the next CSV.
    await page.getByRole('button', { name: 'Remove exported images' }).click()
    await expect(page.getByText('Removed 1 exported image from the library.')).toBeVisible()

    await page.getByRole('link', { name: 'Image Library' }).click()
    await expect(page.getByText('No images in the library')).toBeVisible()

    await page.getByRole('link', { name: 'CSV Export' }).click()
    await expect(page.getByText('No images available for export.', { exact: false })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Export Adobe Stock CSV' })).toBeDisabled()
  } finally {
    await app.close()
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})
