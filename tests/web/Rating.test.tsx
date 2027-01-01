import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'RatingCase' })
})

test('arrow keys and endpoints select half stars in both looks', async ({ page }) => {
  for (const id of ['rating-drawn', 'rating-system']) {
    const track = page.getByTestId(id)
    const selected = track.getByRole('radio', { checked: true })
    await expect(track.getByRole('radio')).toHaveCount(10)
    await expect(track.locator('input[tabindex="0"]')).toHaveCount(1)
    await selected.press('Home')
    await expect(selected).toHaveAccessibleName(/0\.5.*out of.*5/)
    await selected.press('ArrowRight')
    await expect(selected).toHaveAccessibleName(/1.*out of.*5/)
    await selected.press('End')
    await expect(selected).toHaveAccessibleName(/5.*out of.*5/)
    await selected.press('ArrowLeft')
    await expect(selected).toHaveAccessibleName(/4\.5.*out of.*5/)
    await expect(selected).toBeFocused()
  }
})

test('clearing a required rating shows the field error until the next selection', async ({
  page,
}) => {
  const track = page.getByTestId('rating-drawn')
  const clear = page.getByTestId('rating-drawn-clear')
  await expect(clear).toHaveAccessibleName('Clear rating')
  await clear.press('Enter')
  await expect(track.getByRole('radio', { checked: true })).toHaveCount(0)
  await expect(page.getByTestId('rating-drawn-score')).toHaveText('Unrated')
  const error = page.getByText('Please fill out this field.')
  await expect(error).toBeVisible()
  await page.getByTestId('rating-drawn-more').click()
  await expect(error).toBeHidden()
  await expect(track.getByRole('radio').first()).toBeChecked()
})

test('Arabic digits and logical arrows fit a narrow row', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  const track = page.getByTestId('rating-rtl')
  const score = page.getByTestId('rating-rtl-score')
  await expect(score).toHaveText(/٢٫٥.*من.*٥/)
  await track.getByRole('radio', { checked: true }).press('ArrowLeft')
  await expect(score).toHaveText(/٣.*من.*٥/)
  await track.getByRole('radio', { checked: true }).press('ArrowRight')
  await expect(score).toHaveText(/٢٫٥.*من.*٥/)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
