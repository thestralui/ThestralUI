import { expect, test } from '@playwright/test'

import { setupPage } from './test-utils'
import { computedStyle } from './utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { name: 'ButtonCircular', type: 'useCase' })
})

test(`copied skin default circular button is square`, async ({ page }) => {
  const styles = await page.locator('button#circular').evaluate(computedStyle)

  // the default named size (md): 20px line + 8px padding each side + 1px border
  expect(styles.width).toBe(`38px`)
  expect(styles.height).toBe(styles.width)
  expect(styles.borderRadius).toBe(`1000px`)
  const control = page.getByRole('button', { name: 'Pin workspace' })
  await expect(control).toHaveAttribute('aria-pressed', 'false')
  await control.press('Space')
  await expect(control).toHaveAttribute('aria-pressed', 'true')
})
