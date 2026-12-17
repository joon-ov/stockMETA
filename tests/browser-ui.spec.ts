import { test, expect } from '@playwright/test'

test.describe('StockMeta browser UI (mock mode)', () => {
  test('dashboard loads and shows workflow overview', async ({ page }) => {
    await page.goto('/#/')

    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
    await expect(page.getByText('Total images')).toBeVisible()
    await expect(page.getByText('Ready to export', { exact: true })).toBeVisible()
    await expect(page.getByText('Recent images')).toBeVisible()
    await expect(page.getByText('mountain-lake-sunrise.jpg')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Open CSV export' })).toBeVisible()
  })

  test('image library supports filtering and navigation to editor', async ({ page }) => {
    await page.goto('/#/library')

    await expect(page.getByRole('heading', { name: 'Image Library' })).toBeVisible()
    await expect(page.getByText('business-team-meeting.jpg')).toBeVisible()

    await page.getByPlaceholder('Search by filename or title...').fill('coffee')
    await expect(page.getByText('coffee-flatlay-desk.jpg')).toBeVisible()
    await expect(page.getByText('business-team-meeting.jpg')).toHaveCount(0)

    await page.getByPlaceholder('Search by filename or title...').fill('')
    await page.getByRole('combobox').selectOption('error')
    await expect(page.getByText('golden-retriever-park.jpg')).toBeVisible()
    await expect(page.getByText('coffee-flatlay-desk.jpg')).toHaveCount(0)

    await page.getByRole('combobox').selectOption('all')
    await page.getByText('coffee-flatlay-desk.jpg').first().dblclick()
    await expect(page.getByRole('heading', { name: 'Metadata Editor' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'coffee-flatlay-desk.jpg' })).toBeVisible()
  })

  test('image library can remove a single image and clear the library', async ({ page }) => {
    await page.goto('/#/library')

    await expect(page.getByText('mountain-lake-sunrise.jpg').first()).toBeVisible()
    await page.getByRole('button', { name: 'Remove mountain-lake-sunrise.jpg', exact: true }).click()
    await expect(page.getByText('mountain-lake-sunrise.jpg')).toHaveCount(0)
    await expect(page.getByText('7 total')).toBeVisible()

    await page.getByRole('button', { name: 'Clear library' }).click()
    await expect(page.getByText('Remove all 7 images?')).toBeVisible()
    await page.getByRole('button', { name: 'Remove all' }).click()

    await expect(page.getByText('No images in the library')).toBeVisible()
    await expect(page.getByText('0 total')).toBeVisible()
  })

  test('metadata editor can remove the current image', async ({ page }) => {
    await page.goto('/#/editor')

    await expect(page.getByRole('heading', { name: 'mountain-lake-sunrise.jpg' })).toBeVisible()
    await page.getByRole('button', { name: 'Remove image' }).click()

    await expect(page.getByRole('heading', { name: 'mountain-lake-sunrise.jpg' })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'business-team-meeting.jpg' })).toBeVisible()
  })

  test('metadata editor validates and updates metadata', async ({ page }) => {
    await page.goto('/#/editor')

    await expect(page.getByRole('heading', { name: 'Metadata Editor' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Adobe Stock metadata' })).toBeVisible()

    // Select a known image from the filmstrip
    await page.getByRole('button', { name: /2\. business-team-meeting\.jpg/ }).click()
    await expect(page.getByRole('heading', { name: 'business-team-meeting.jpg' })).toBeVisible()

    const titleField = page.getByPlaceholder('Describe the image clearly and accurately...')
    await titleField.fill('Business team collaborating in modern office')
    await expect(page.getByText(/\d+\/200/)).toBeVisible()

    // Category can be changed (numeric ID is stored/exported)
    await page.locator('select').filter({ hasText: 'Select an Adobe Stock category...' }).selectOption('3')
    await expect(page.getByText('Metadata is valid')).toBeVisible()

    // Adding more keywords above the AI target must stay valid (26–49 accepted).
    const keywordInput = page.getByLabel('Add keyword')
    await keywordInput.fill('sunlight, teamwork, success, motivation')
    await keywordInput.press('Enter')
    await expect(page.getByText('30 · 26–49 allowed')).toBeVisible()
    await expect(page.getByText('Metadata is valid')).toBeVisible()

    // Approve updates status
    await page.getByRole('button', { name: 'Approve metadata' }).click()
    await expect(page.getByText('Approved').first()).toBeVisible()
  })

  test('csv export shows preview and browser-mode export message', async ({ page }) => {
    await page.goto('/#/export')

    await expect(page.getByRole('heading', { name: 'CSV Export' })).toBeVisible()
    await expect(page.getByText('Export review')).toBeVisible()
    await expect(page.getByText('Filename,Title,Keywords,Category', { exact: false })).toBeVisible()
    await expect(page.getByText('mountain-lake-sunrise.jpg').first()).toBeVisible()

    await page.getByRole('button', { name: 'Export Adobe Stock CSV' }).click()
    await expect(page.getByText('CSV export is available in the desktop app (Phase 2 build).')).toBeVisible()
  })

  test('csv export can remove a row from the library', async ({ page }) => {
    await page.goto('/#/export')

    await expect(page.getByText('mountain-lake-sunrise.jpg').first()).toBeVisible()
    await page.getByRole('button', { name: 'Remove mountain-lake-sunrise.jpg', exact: true }).click()
    await expect(page.getByText('mountain-lake-sunrise.jpg')).toHaveCount(0)
  })

  test('settings supports mock connection test and save', async ({ page }) => {
    await page.goto('/#/settings')

    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
    await expect(page.getByLabel('Ollama URL')).toHaveValue('http://localhost:11434')
    await expect(page.getByLabel('Vision model')).toHaveValue('qwen2.5vl:7b')

    await page.getByRole('button', { name: 'Test connection' }).click()
    await expect(page.getByText('Connection successful')).toBeVisible()

    await page.getByLabel('Ollama URL').fill('http://localhost:9999')
    await page.getByRole('button', { name: 'Test connection' }).click()
    await expect(page.getByText('Connection failed')).toBeVisible()

    await page.getByLabel('Ollama URL').fill('http://localhost:11434')
    await page.getByRole('button', { name: 'Save settings' }).click()
    await expect(page.getByText('Settings saved.')).toBeVisible()
  })
})
