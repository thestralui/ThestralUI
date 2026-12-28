import { expect, test } from '@playwright/test'
import { setupPage } from '../web/test-utils'

test('T-13 notification settings retain the selected value and focused control at narrow widths and zoom', async ({
  page,
}) => {
  await setupPage(page, { type: 'useCase', name: 'CombinedFormScreen' })
  await page.getByRole('tab', { name: 'Notifications' }).click()
  const toggle = page.getByRole('switch', { name: 'Email digest' })
  await toggle.click()
  await toggle.focus()
  for (const [width, zoom] of [
    [320, 1],
    [1280, 2],
    [1280, 4],
  ]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate((scale) => {
      document.documentElement.style.zoom = String(scale)
    }, zoom)
    await expect(toggle).toBeFocused()
    await expect(toggle).toBeChecked()
    const rect = await toggle.boundingBox()
    expect(rect).toBeTruthy()
    expect(rect!.x).toBeGreaterThanOrEqual(0)
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(width)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBeLessThanOrEqual(width)
  }
})
