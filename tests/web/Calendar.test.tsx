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

test('the calendar and closed range follow the page direction before interaction', async ({
  page,
}) => {
  await page.route('**/?*', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace('<html ', '<html dir="rtl" ')
    await route.fulfill({ response, body })
  })
  const left = (id: string) =>
    page.getByTestId(id).evaluate((node) => node.getBoundingClientRect().left)
  await setupPage(page, { type: 'useCase', name: 'CalendarCase' })
  expect(await left('arrival-2024-02-28')).toBeGreaterThan(
    await left('arrival-2024-02-29')
  )
  await setupPage(page, { type: 'useCase', name: 'DateRangePickerCase' })
  expect(await left('stay')).toBeGreaterThan(await left('stay-clear'))
  await expect(page.getByTestId('stay-days')).toHaveCSS('direction', 'ltr')
})
