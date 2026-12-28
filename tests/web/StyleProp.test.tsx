import { expect, test } from '@playwright/test'

import { setupPage } from './test-utils'
import { getStyles } from './utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { name: 'StyleProp', type: 'useCase' })
})

test(`style prop flattens`, async ({ page }) => {
  // var(--color-9) resolves to v6 light `color-9` = mauve-800 #54515a.
  // engines serialize the computed background shorthand differently, so compare
  // against a plain element given that background in the same engine
  const [actual, expected] = await page
    .getByTestId('style-prop')
    .first()
    .evaluate((el) => {
      const reference = document.createElement('div')
      reference.style.background =
        'radial-gradient(rgb(84, 81, 90), rgba(0, 0, 0, 0) 70%)'
      document.body.append(reference)
      const values = [
        getComputedStyle(el).background,
        getComputedStyle(reference).background,
      ]
      reference.remove()
      return values
    })
  expect(actual).toBe(expected)
})

test(`className prop flattens`, async ({ page }) => {
  expect((await getStyles(page.getByTestId('class-name').first())).backgroundColor).toBe(
    `rgb(255, 0, 0)`
  )
})
