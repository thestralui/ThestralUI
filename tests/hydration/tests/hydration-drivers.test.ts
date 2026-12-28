import { expect } from '@playwright/test'
import { test } from './fixture'

for (const driver of ['css', 'default']) {
  test(`${driver} adopts the server transform and responds to updates`, async ({
    page,
    openServerPage,
  }) => {
    const hydrate = await openServerPage('/drivers')
    const sample = page.getByTestId(driver)
    await expect(sample).toHaveCSS('translate', '50px 20px')
    await expect(sample).toHaveCSS('scale', '1.1')
    await expect(sample).toHaveCSS('rotate', '5deg')
    await expect(sample).toHaveCSS('opacity', '1')
    const initial = (await sample.boundingBox())!
    await hydrate()
    await page.getByRole('button', { name: 'Change opacity' }).click()
    await expect(sample).toHaveCSS('opacity', '0.5')
    const final = (await sample.boundingBox())!
    for (const key of ['x', 'y', 'width', 'height'] as const) {
      expect(final[key]).toBeCloseTo(initial[key], 2)
    }
  })
}
