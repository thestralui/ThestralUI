import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'PaginationCase' })
})

test('keeps focus and one copy of each endpoint through a keyboard change', async ({
  page,
}) => {
  const pager = page.getByRole('navigation', { name: 'Orders' })
  const next = pager.getByRole('button', { name: 'Next page' })
  await next.press('Enter')
  await expect(next).toBeFocused()
  await expect(pager.locator('button[aria-current=page]')).toHaveText('3')
  await expect(pager.getByText('42', { exact: true })).toHaveCount(1)
  await page.setViewportSize({ width: 320, height: 700 })
  await expect(page.getByTestId('pages-current')).toHaveText('Page 3 of 42')
  await expect(next).toBeFocused()
})

test('retains real links for ordinary and modified clicks', async ({ page }) => {
  const links = page.getByRole('navigation', { name: 'Results' })
  await expect(links.locator('a[aria-current=page]')).toHaveAttribute('href', '#result-1')
  const next = links.getByRole('link', { name: 'Next page' })
  await next.dispatchEvent('click', { ctrlKey: true })
  await expect(page.getByTestId('page-requested')).toHaveText('Requested 0')
  await next.click()
  await expect(page).toHaveURL(/#result-2$/)
  await expect(page.getByTestId('page-requested')).toHaveText('Requested 3')
})
