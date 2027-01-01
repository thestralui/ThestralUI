import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'DateRangePickerCase' })
})
test('crosses New Year with the keyboard and commits both endpoints', async ({
  page,
}) => {
  await page.getByTestId('stay').click()
  const start = page.getByTestId('stay-2024-12-31')
  await start.press('Enter')
  await expect(page.getByTestId('stay-apply')).toBeDisabled()
  await start.press('ArrowRight')
  await expect(page.getByTestId('stay-2025-01-01')).toBeFocused()
  await page.keyboard.press('Enter')
  await page.getByTestId('stay-apply').click()
  await expect(page.getByTestId('stay-days')).toHaveText('31 – 1')
  await page.getByTestId('stay-clear').click()
  await expect(page.getByTestId('stay-days')).toHaveText('Empty')
})
test('each browser date input bounds the other', async ({ page }) => {
  await page.getByTestId('trip').click()
  const start = page.getByTestId('trip-start')
  const end = page.getByTestId('trip-end')
  await expect(start).toHaveAttribute('min', '2024-12-01')
  await start.fill('2024-12-15')
  await expect(end).toHaveAttribute('min', '2024-12-15')
  await end.fill('2025-01-10')
  await expect(start).toHaveAttribute('max', '2025-01-10')
  await page.getByTestId('trip-apply').click()
  await expect(page.getByTestId('trip-clear')).toBeVisible()
})

test('the Arabic example localizes range endpoints and actions inside the dialog', async ({
  page,
}) => {
  await page.getByTestId('rtl').click()
  await expect(page.getByText(/^تاريخ البدء/)).toBeVisible()
  await expect(page.getByText(/^تاريخ الانتهاء/)).toBeVisible()
  await expect(page.getByTestId('rtl-apply')).toHaveText('تطبيق')
})
