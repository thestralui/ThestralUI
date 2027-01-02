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
  await page.setViewportSize({ width: 320, height: 360 })
  await expect(page.getByTestId('visit-cancel')).toBeInViewport({ ratio: 1 })
  await expect(page.getByTestId('visit-apply')).toBeInViewport({ ratio: 1 })
  await page.getByTestId('visit-2024-02-29').click()
  await expect(page.getByTestId('visit-apply')).toBeInViewport({ ratio: 1 })
  await page.getByTestId('visit-apply').click()
  await expect(page.getByTestId('visit-day')).toHaveText('29')
  await expect(page.getByTestId('visit-surface')).toBeHidden()
})

test('enlarged text keeps the selected date visible in both inline calendars', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 1000 })
  await page.addStyleTag({
    content:
      'html,body,input,button,label,span{font-size:30px!important;line-height:1.3!important}',
  })
  const arrival = page.getByTestId('arrival-2024-01-31')
  await expect(arrival).toHaveText('Wed 31')
  await expect(arrival).toHaveAccessibleName(/January/)
  await expect(arrival).toBeInViewport()
  const returning = page.getByTestId('return-2024-02-29')
  await expect(returning).toHaveText(/29$/)
  await expect(returning).toHaveAccessibleName(/February/)
  await page.getByTestId('return').scrollIntoViewIfNeeded()
  await expect(returning).toBeInViewport()
  await returning.press('ArrowLeft')
  await expect(page.getByTestId('return-2024-02-28')).toBeFocused()
})
