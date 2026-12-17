import { test, expect, _electron as electron } from '@playwright/test'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

test('Electron app launches and renders main screens', async () => {
  const mainPath = path.join(__dirname, '..', 'dist-electron', 'main.js')
  const distIndex = path.join(__dirname, '..', 'dist', 'index.html')
  test.skip(!fs.existsSync(mainPath) || !fs.existsSync(distIndex), 'Build artifacts missing (run npm run build first)')

  const app = await electron.launch({
    args: [mainPath],
    env: {
      ...process.env,
      NODE_ENV: 'test',
    },
  })

  const page = await app.firstWindow()
  await page.waitForLoadState('domcontentloaded')

  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('Total images')).toBeVisible()

  await page.getByRole('link', { name: 'Image Library' }).click()
  await expect(page.getByRole('heading', { name: 'Image Library' })).toBeVisible()

  await page.getByRole('link', { name: 'Metadata Editor' }).click()
  await expect(page.getByRole('heading', { name: 'Metadata Editor' })).toBeVisible()

  await page.getByRole('link', { name: 'CSV Export' }).click()
  await expect(page.getByRole('heading', { name: 'CSV Export' })).toBeVisible()

  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await expect(page.getByLabel('Ollama URL')).toBeVisible()

  await app.close()
})
