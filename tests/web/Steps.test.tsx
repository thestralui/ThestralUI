import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('keeps the ordered list and zero progress readable at narrow widths', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await setupPage(page, { type: 'useCase', name: 'StepsCase' })
  const rows = page.getByRole('list', { name: 'Order' }).getByRole('listitem')
  await expect(rows).toHaveCount(3)
  await expect(rows.nth(1)).toHaveAttribute('aria-current', 'step')
  await expect(rows.nth(1)).toHaveAccessibleName(
    'Dispatched, Current · Collected by the courier'
  )
  await expect(rows.nth(1)).not.toContainText('Current')
  await expect(rows.first().getByTestId('symbol-check')).toBeVisible()
  await expect(rows.nth(1).getByText('2', { exact: true })).toBeVisible()
  await expect(rows.nth(1)).toContainText('Collected by the courier')
  await expect(page.getByTestId('delivery-progress')).toHaveAttribute(
    'aria-valuenow',
    '0'
  )
  await expect(page.getByTestId('empty').getByRole('progressbar')).toHaveCount(0)
  await expect(page.getByTestId('steps-rtl-progress')).toHaveAttribute(
    'aria-valuetext',
    '٠ / ١'
  )
  const fraction = page.getByText(/^٠.*\/.*١$/)
  await expect(fraction).toHaveCSS('direction', 'ltr')
  expect(
    await fraction.evaluate((node) => {
      const text = node.firstChild!
      const range = document.createRange()
      const left = (offset: number) => {
        range.setStart(text, offset)
        range.setEnd(text, offset + 1)
        return range.getBoundingClientRect().left
      }
      return left(0) < left(text.textContent!.indexOf('١'))
    })
  ).toBe(true)
  const delivery = page.getByRole('list', { name: 'Delivery' })
  await expect(delivery).toHaveCSS('flex-direction', 'column')
  await page.setViewportSize({ width: 640, height: 700 })
  await expect(delivery).toHaveCSS('flex-direction', 'row')
  await page.addStyleTag({ content: 'html { font-size: 200% !important }' })
  await expect(delivery).toHaveCSS('flex-direction', 'column')
  const marker = rows.nth(1).getByText('2', { exact: true })
  const box = await marker.evaluate((text) => {
    const { width, height } = text.parentElement!.getBoundingClientRect()
    return { width, height }
  })
  expect(box.width).toBeGreaterThan(40)
  expect(box.width).toBeCloseTo(box.height, 0)
})
