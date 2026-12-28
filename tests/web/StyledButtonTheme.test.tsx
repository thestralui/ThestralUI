import { expect, test } from '@playwright/test'

import { setupPage } from './test-utils'
import { computedStyle } from './utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { name: 'StyledButtonTheme', type: 'useCase' })
})

test(`button + styled + createStyledHOC + theme works`, async ({ page }) => {
  const styles = await page.locator('#test').evaluate(computedStyle)

  const referenceStyles = await page
    .locator('#test-theme-reference')
    .evaluate(computedStyle)

  // Button intentionally rises one surface level within the authored green Theme.
  expect(styles.backgroundColor).toBe(referenceStyles.backgroundColor)
  expect(styles.backgroundColor).not.toBe('rgba(0, 0, 0, 0)')

  const styles2 = await page.locator('#test2').evaluate(computedStyle)

  expect(styles2.backgroundColor).toBe(`rgb(0, 0, 0)`)
})
