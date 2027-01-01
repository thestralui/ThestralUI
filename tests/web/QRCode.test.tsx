import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('renders a crisp plate in both looks and directions', async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'QRCodeCase' })
  await page.setViewportSize({ width: 320, height: 700 })
  const drawn = page.getByTestId('qr-drawn').getByRole('img')
  const system = page.getByTestId('qr-system').getByRole('img')
  await expect(drawn).toHaveAccessibleName('Gallery admission')
  await expect(system).toHaveAccessibleName('تذكرة الدخول')
  await expect(system.locator('path')).toHaveAttribute(
    'd',
    (await drawn.locator('path').getAttribute('d'))!
  )
  await page.emulateMedia({ colorScheme: 'dark', forcedColors: 'active' })
  for (const plate of [drawn, system]) {
    if (await page.evaluate(() => CSS.supports('forced-color-adjust', 'none'))) {
      await expect(plate).toHaveCSS('forced-color-adjust', 'none')
    }
    await expect(plate.locator('path')).toHaveCSS('fill', 'rgb(0, 0, 0)')
    await expect(plate.locator('rect')).toHaveCSS('fill', 'rgb(255, 255, 255)')
    const pitch = await plate
      .locator('svg')
      .evaluate(
        (svg: SVGSVGElement) =>
          (svg.width.baseVal.value * window.devicePixelRatio) / svg.viewBox.baseVal.width
      )
    expect(pitch).toBeCloseTo(Math.round(pitch))
    expect(pitch).toBeGreaterThanOrEqual(2)
  }
})

test('keeps whole physical modules at fractional and high display scales', async ({
  browser,
  baseURL,
}) => {
  for (const deviceScaleFactor of [1.5, 3]) {
    const page = await browser.newPage({
      baseURL,
      deviceScaleFactor,
      viewport: { width: 375, height: 740 },
    })
    try {
      await setupPage(page, { type: 'useCase', name: 'QRCodeCase' })
      const drawing = page.getByTestId('qr-drawn').locator('svg')
      await expect
        .poll(() =>
          drawing.evaluate((node: SVGSVGElement) => {
            const modules = node.viewBox.baseVal.width
            return Math.abs(
              node.getBoundingClientRect().width * devicePixelRatio -
                modules * Math.floor((192 * devicePixelRatio) / modules)
            )
          })
        )
        .toBeLessThan(0.1)
    } finally {
      await page.close()
    }
  }
})
