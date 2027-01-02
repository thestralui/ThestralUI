import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('reads events in order and retries with the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await setupPage(page, { type: 'useCase', name: 'TimelineCase' })
  const rows = page.getByRole('list', { name: 'Updates' }).getByRole('listitem')
  await expect(rows.first()).toContainText('Review complete')
  await expect(rows.last()).toContainText('Published')
  await expect(page.getByTestId('history-record')).toContainText('٢٠٢٦')
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl'
  })
  await expect(rows.first()).toHaveCSS('direction', 'rtl')
  const date = rows.first().getByText(/10 Jul 2026/)
  await expect(date).toHaveCSS('direction', 'ltr')
  const dayBeforeMonth = await date.evaluate((element) => {
    const text = element.firstChild!
    const range = document.createRange()
    const left = (index: number) => {
      range.setStart(text, index)
      range.setEnd(text, index + 1)
      return range.getBoundingClientRect().left
    }
    return left(0) < left(text.textContent!.indexOf('Jul'))
  })
  expect(dayBeforeMonth).toBe(true)
  await page.getByRole('button', { name: 'Try again' }).press('Enter')
  await expect(page.getByText('No replies')).toBeVisible()
})
