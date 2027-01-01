import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'DatePickerCase' })
})
test('pages across a leap year and restores focus after cancelling', async ({ page }) => {
  await page.getByTestId('arrival-2024-01-31').press('PageDown')
  const leap = page.getByTestId('arrival-2024-02-29')
  await expect(leap).toBeFocused()
  await leap.press('Shift+PageDown')
  await expect(page.getByTestId('arrival-2025-02-28')).toBeFocused()
  const visit = page.getByTestId('visit')
  await visit.click()
  await page.getByTestId('visit-2024-02-29').click()
  await page.keyboard.press('Escape')
  await expect(visit).toBeFocused()
  await expect(page.getByTestId('visit-day')).toHaveText('28')
  await expect(page.getByTestId('meeting')).toHaveAttribute('type', 'datetime-local')
})
test('a compact dialog applies the chosen day once', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.getByTestId('visit').click()
  await page.getByTestId('visit-2024-02-29').click()
  await page.getByTestId('visit-apply').click()
  await expect(page.getByTestId('visit-day')).toHaveText('29')
  await expect(page.getByTestId('visit-surface')).toBeHidden()
})
