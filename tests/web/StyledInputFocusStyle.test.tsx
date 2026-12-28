import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'
import { computedStyle } from './utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { name: 'StyledInputFocusStyle', type: 'useCase' })
})

test(`styled input + focus clause`, async ({ page }) => {
  const input = page.locator('input')

  await input.focus()

  const styles = await input.evaluate(computedStyle)

  expect(styles.borderColor).toBe(`rgb(0, 0, 255)`)
  expect(styles.borderWidth).toBe(`10px`)
})
