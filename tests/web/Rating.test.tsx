import { expect, test, type Page } from '@playwright/test'
import { setupPage } from './test-utils'

const openRating = (page: Page) =>
  setupPage(page, { type: 'useCase', name: 'RatingCase' })

test('arrow keys and endpoints select half stars in both looks', async ({ page }) => {
  await openRating(page)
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
  await openRating(page)
  const track = page.getByTestId('rating-drawn')
  const clear = page.getByTestId('rating-drawn-clear')
  await expect(page.getByTestId('rating-system-clear')).toHaveCount(0)
  await expect(clear).toHaveAccessibleName('Clear rating')
  await clear.press('Enter')
  await expect(track.getByRole('radio', { checked: true })).toHaveCount(0)
  await expect(page.getByTestId('rating-drawn-score')).toHaveText('Unrated')
  const error = page.getByText('Please fill out this field.')
  await expect(error).toBeVisible()
  await track.getByRole('radio').first().click()
  await expect(error).toBeHidden()
  await expect(track.getByRole('radio').first()).toBeChecked()
})

test('Arabic digits and logical arrows fit a narrow row', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await openRating(page)
  const track = page.getByTestId('rating-rtl')
  const score = page.getByTestId('rating-rtl-score')
  await expect(score).toHaveText(/٢٫٥.*من.*٥/)
  await track.getByRole('radio', { checked: true }).press('ArrowLeft')
  await expect(score).toHaveText(/٣.*من.*٥/)
  await track.getByRole('radio', { checked: true }).press('ArrowRight')
  await expect(score).toHaveText(/٢٫٥.*من.*٥/)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('both tracks start on the right at first paint on an RTL page', async ({ page }) => {
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const root = document.documentElement
      if (!root) return
      root.dir = 'rtl'
      const tracks = document.querySelectorAll(
        '[data-testid="rating-drawn"], [data-testid="rating-system"]'
      )
      if (tracks.length < 2) return
      observer.disconnect()
      for (const track of tracks) {
        const choices = track.querySelectorAll('input')
        const first = choices[0]!.getBoundingClientRect()
        const last = choices[choices.length - 1]!.getBoundingClientRect()
        track.setAttribute('data-first-edge', first.x > last.x ? 'right' : 'left')
      }
    })
    observer.observe(document, { childList: true, subtree: true })
  })
  await openRating(page)
  for (const id of ['rating-drawn', 'rating-system']) {
    const track = page.getByTestId(id)
    await expect(track).toHaveAttribute('data-first-edge', 'right')
    const box = (await track.boundingBox())!
    await page.mouse.click(box.x + box.width * 0.95, box.y + box.height / 2)
    await expect(track.getByRole('radio').first()).toBeChecked()
  }
})

test('the clear label grows with the text size', async ({ page }) => {
  await openRating(page)
  const label = page.getByText('Clear rating', { exact: true })
  const fontSize = () =>
    label.evaluate((node) => parseFloat(getComputedStyle(node).fontSize))
  const initial = await fontSize()
  await page.addStyleTag({ content: 'html { font-size: 200% }' })
  expect(await fontSize()).toBeGreaterThan(initial * 1.8)
})
