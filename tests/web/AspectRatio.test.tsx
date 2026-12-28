import { expect, test } from '@playwright/test'

import { setupPage } from './test-utils'

for (const mode of ['CSS', 'padding fallback']) {
  test(`AspectRatio resizes the image in RTL using ${mode}`, async ({ page }) => {
    if (mode === 'padding fallback') {
      await page.addInitScript(() => {
        const supports = CSS.supports.bind(CSS)
        CSS.supports = (property: string, value?: string) => {
          if (property.includes('aspect-ratio')) return false
          return value === undefined ? supports(property) : supports(property, value)
        }
      })
    }
    await setupPage(page, { type: 'useCase', name: 'AspectRatioFixture' })
    const frame = page.getByTestId('aspect-ratio-frame')
    const image = frame.getByRole('img')
    await expect(image).toHaveAccessibleName(/.+/)
    if (mode === 'padding fallback') {
      // Make CSS aspect-ratio ineffective even in a modern browser.
      await page.addStyleTag({
        content: '[data-testid="aspect-ratio-frame"] { aspect-ratio: auto !important }',
      })
    } else {
      await expect(frame).toHaveCSS('aspect-ratio', /^(?!auto$).+/)
    }
    for (const width of [160, 320]) {
      await page.addStyleTag({
        content: `[data-testid="aspect-ratio-container"] { direction: rtl; width: ${width}px !important }`,
      })
      await expect(frame).toHaveCSS('direction', 'rtl')
      const box = await frame.boundingBox()
      expect(box).toMatchObject({ width, height: (width * 9) / 16 })
      expect(await image.boundingBox()).toEqual(box)
    }
  })
}
