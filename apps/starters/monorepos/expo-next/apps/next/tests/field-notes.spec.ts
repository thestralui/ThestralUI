import { expect, test } from '@playwright/test'

test.describe('server-rendered notes', () => {
  test.use({ javaScriptEnabled: false })

  test('renders the list and its design tokens before hydration', async ({ page }) => {
    const response = await page.goto('/')
    expect(response?.status()).toBe(200)
    const heading = page.getByRole('heading', { name: 'Field notes' })
    const row = page.getByRole('button', { name: 'Trail survey' })
    await expect(heading).toBeVisible()
    await expect(row).toBeVisible()
    await expect(page.locator('html')).toHaveCSS('--c-space-gutter', '24px')
    await expect(heading.locator('..')).toHaveCSS('padding-left', '24px')
    await expect(heading).toHaveCSS('font-size', '36px')
    await expect(row).toHaveCSS('justify-content', 'space-between')
  })
})

test('edits a note with the keyboard and switches themes', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await page.getByRole('button', { name: 'Trail survey' }).click()
  await expect(page.getByRole('heading', { name: 'Trail survey' })).toBeVisible()
  await page.getByRole('button', { name: 'Edit note' }).click()
  const title = page.getByRole('textbox', { name: 'Note title' })
  await title.fill('Ridge walk')
  await title.press('Enter')
  await expect(page.getByRole('heading', { name: 'Ridge walk' })).toBeVisible()
  await page.getByRole('button', { name: 'Back to notes' }).click()
  await expect(page.getByRole('button', { name: 'Ridge walk' })).toBeVisible()

  const screen = page.getByTestId('notes-screen')
  const light = await screen.evaluate((node) => getComputedStyle(node).backgroundColor)
  await page.getByRole('button', { name: 'Use dark mode' }).click()
  await expect(page.getByRole('button', { name: 'Use light mode' })).toBeVisible()
  await expect(screen).not.toHaveCSS('background-color', light)
  expect(errors).toEqual([])
})
