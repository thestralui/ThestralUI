import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('inspects RTL points by touch and keyboard and discloses the complete series', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await setupPage(page, { type: 'useCase', name: 'ChartCase' })
  const plot = page.getByTestId('balance')
  const value = page.getByTestId('balance-value')
  await plot.press('ArrowLeft')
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
