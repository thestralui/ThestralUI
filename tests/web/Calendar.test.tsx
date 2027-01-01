import { test, expect } from '@playwright/test'
import { setupPage } from './test-utils'
test('a single day stays in the tab order across months', async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'CalendarCase' })
  const start = page.getByTestId('arrival-2024-02-28')
  await start.press('ArrowRight')
  await page.getByTestId('arrival-2024-02-29').press('ArrowRight')
  const march = page.getByTestId('arrival-2024-03-01')
  await expect(march).toBeFocused()
  await march.press('Enter')
  await expect(page.getByTestId('arrival-summary')).toHaveText('Mar 1, 2024')
  await expect(
    page.locator('[data-testid^=arrival-][data-day][tabindex="0"]')
  ).toHaveCount(1)
  await expect(page.getByTestId('departure-summary')).toHaveText('Choose a date')
})
