import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('inspects RTL points by touch and keyboard and discloses the complete series', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await setupPage(page, { type: 'useCase', name: 'ChartCase' })
  const plot = page.getByTestId('balance')
  const value = page.getByTestId('balance-value')
  await expect(value).toHaveCount(0)
  await expect(page.getByText('−$10', { exact: true })).toHaveCount(3)
  await expect(page.getByText('$10', { exact: true })).toHaveCount(3)
  await expect(page.getByText('0', { exact: true })).toHaveCount(3)
  const rightAxis = page.getByText('−$10', { exact: true }).last()
  await expect
    .poll(async () => {
      const bounds = await plot.boundingBox()
      const tick = await rightAxis.boundingBox()
      return !!bounds && !!tick && tick.x >= bounds.x + bounds.width
    })
    .toBe(true)
  await plot.press('ArrowLeft')
  await expect(plot.getByRole('tooltip')).toBeVisible()
  await expect(value).toHaveText('Tue · $4')
  await plot.click({ position: { x: 6, y: 52 } })
  await expect(value).toHaveText('Thu · −$1')
  await plot.press('Home')
  await expect(value).toHaveText('Mon · −$8')
  await plot.press('End')
  await expect(value).toHaveText('Thu · −$1')
  const button = page.getByTestId('balance-disclosure')
  await button.press('Enter')
  const table = page.getByRole('table', { name: 'الرصيد' })
  await expect(table.getByRole('rowheader')).toHaveText(['Mon', 'Tue', 'Wed', 'Thu'])
  await expect(table.getByRole('cell')).toHaveText(['−$8', '$4', '$9', '−$1'])
  await button.press('Space')
  await expect(table).toHaveCount(0)
})

test('fits horizontal labels at large text sizes without clipping the line', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await setupPage(page, { type: 'useCase', name: 'ChartCase' })
  await page.addStyleTag({
    content: 'span { font-size: 32px !important; line-height: 1.4 !important }',
  })
  const label = page.getByTestId('flow').getByText('Mon', { exact: true })
  await expect(label).toBeVisible()
  await expect
    .poll(() =>
      label.evaluate((node) => {
        const bounds = node.getBoundingClientRect()
        const axis = node.parentElement!.getBoundingClientRect()
        return (
          bounds.height >= 40 &&
          bounds.bottom <= axis.bottom + 1 &&
          node.parentElement!.childElementCount < 4
        )
      })
    )
    .toBe(true)
})
