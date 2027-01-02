import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'DataTableCase' })
})

test('uses real table semantics, stable ties and a keyboard-operated mixed page selector', async ({
  page,
}) => {
  const table = page.getByRole('table', { name: 'Invoices' })
  await expect(table.locator('caption')).toHaveText('Invoices')
  await expect(table.locator('thead th[scope="col"]')).toHaveCount(4)
  await expect(table.locator('tbody tr')).toHaveCount(2)
  const first = table.getByRole('checkbox', { name: 'Select A-12' })
  await first.press('Space')
  const selectPage = table.getByRole('checkbox', { name: 'Select this page' })
  await expect(selectPage).toHaveAttribute('aria-checked', 'mixed')
  await selectPage.press('Space')
  await expect(page.getByTestId('invoice-selection')).toHaveText('Selected A-12, A-02')
  await page.getByTestId('invoices-pages-next').click()
  const sort = table.getByRole('button', { name: 'Sort by Amount' })
  const word = sort.getByText('Amount', { exact: true })
  const before = await word.boundingBox()
  await sort.press('Enter')
  await expect(sort.getByTestId('symbol-up')).toBeVisible()
  const after = await word.boundingBox()
  expect(after!.x).toBeCloseTo(before!.x, 0)
  await expect(table.locator('thead th').last()).toHaveCSS('text-align', 'end')
  await expect(table.locator('tbody td').last()).toHaveCSS('text-align', 'end')
  await expect(table.locator('thead th[aria-sort]')).toHaveAttribute(
    'aria-sort',
    'ascending'
  )
  await expect(table.locator('tbody tr').first()).toContainText('A-02')
  await expect(table.locator('tbody tr').last()).toContainText('A-15')
  await expect(table.getByRole('checkbox', { name: 'Select A-02' })).toBeChecked()
})

test('keeps pinned columns at logical edges in a zoomed RTL system table', async ({
  page,
}) => {
  await page.setViewportSize({ width: 420, height: 800 })
  await page.getByTestId('table-look').click()
  await page.getByTestId('table-direction').click()
  const table = page.getByRole('table', { name: 'Invoices' })
  await table.evaluate((element) => element.style.setProperty('zoom', '1.25'))
  const cells = table.locator('tbody tr').first().locator('td')
  const invoice = cells.filter({ hasText: 'A-12' })
  const amount = cells.filter({ hasText: '$90' })
  await expect(invoice).toHaveCSS('position', 'sticky')
  await expect(amount).toHaveCSS('position', 'sticky')
  await expect(invoice).toHaveCSS('right', '52px')
  await expect(amount).toHaveCSS('left', '0px')
  const before = await invoice.boundingBox()
  await table.evaluate((element) => {
    let host = element.parentElement
    while (host && host.scrollWidth <= host.clientWidth) host = host.parentElement
    if (!host) throw new Error('Expected horizontal overflow')
    host.scrollLeft = -host.scrollWidth
    if (host.scrollLeft === 0) throw new Error('Expected RTL horizontal scroll')
  })
  const after = await invoice.boundingBox()
  expect(after!.x).toBeCloseTo(before!.x, 0)
})

test('allows every column to scroll into view when the sticky bands would overlap', async ({
  page,
}) => {
  await page.getByTestId('table-width').click()
  const table = page.getByRole('table', { name: 'Invoices' })
  const first = table.locator('tbody tr').first()
  const customer = first.getByText('North Pier')
  const amount = first.getByText('$90')
  await expect(first.getByRole('cell').first()).toHaveCSS('position', 'static')
  await expect(amount).toHaveCSS('position', 'static')
  const hint = page.getByTestId('invoices-scroll-hint')
  await expect(hint).toBeInViewport()
  await customer.scrollIntoViewIfNeeded()
  await expect(customer).toBeInViewport()
  await amount.scrollIntoViewIfNeeded()
  await expect(amount).toBeInViewport()
  await page.getByTestId('invoices-select-A-12').press('Space')
  await expect(first.getByText('A-12')).toBeInViewport()
  await expect(hint).toBeInViewport()
  await page.getByTestId('table-width').click()
  await expect(hint).toHaveCount(0)
  await expect(amount).toHaveCSS('position', 'sticky')
})

test('keeps the newest response when jumping through a million remote invoices', async ({
  page,
}) => {
  await page.getByTestId('table-source').click()
  const range = page.getByTestId('invoices-range')
  await expect(range).toHaveText(/1 to 2 of 1,?000,?000/)
  const next = page.getByTestId('invoices-pages-next')
  await next.click()
  await next.click()
  await expect(range).toHaveText(/5 to 6 of 1,?000,?000/)
  const rows = page.getByRole('table').locator('tbody tr')
  await expect(rows.first()).toContainText('R-5')
  await page.waitForTimeout(400)
  await expect(rows.first()).toContainText('R-5')
  await expect(rows.last()).toContainText('R-6')
})
