import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('exposes bounded meters, logical fill and high contrast tracks', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await setupPage(page, { type: 'useCase', name: 'GaugeCase' })
  const pressure = page.getByRole('meter', { name: 'Pressure' })
  await expect(pressure).toHaveAttribute('aria-valuenow', '1.25')
  await expect(pressure).toHaveAttribute('aria-valuetext', '1.25 bar')
  await expect(page.locator('meter')).toHaveCount(3)
  await expect(page.getByTestId('system-meter')).toHaveAttribute('value', '100')
  const storage = page.getByTestId('storage')
  const ring = await storage.locator('svg').boundingBox()
  const reading = await storage.getByText('50%', { exact: true }).boundingBox()
  expect(
    Math.abs(reading!.x + reading!.width / 2 - ring!.x - ring!.width / 2)
  ).toBeLessThan(2)
  expect(
    Math.abs(reading!.y + reading!.height / 2 - ring!.y - ring!.height / 2)
  ).toBeLessThan(2)
  const rtl = page.getByTestId('quota')
  const track = rtl.locator('[data-meter-track]')
  const fill = rtl.locator('[data-meter-fill]')
  const end = async (element: typeof track) =>
    element.evaluate((n) => n.getBoundingClientRect().right)
  expect(await end(track)).toBeCloseTo(await end(fill), 0)
  if (browserName === 'chromium') {
    await page.emulateMedia({ forcedColors: 'active' })
    await expect(track).toHaveCSS('outline-style', 'solid')
  }
})
