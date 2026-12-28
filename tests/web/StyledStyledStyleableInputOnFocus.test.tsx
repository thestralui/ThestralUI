import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'
import { computedStyle } from './utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { name: 'StyledStyledStyleableInputOnFocus', type: 'useCase' })
})

test(`styled createStyledHOC input + onFocus`, async ({ page }) => {
  const input = page.locator('#onFocus')

  await input.focus()

  await page.waitForFunction(
    async () => {
      const inputElement = document.querySelector('#onFocus')
      return inputElement?.getAttribute('data-onfocus') === 'true'
    },
    { timeout: 2000 }
  )

  const styles = await input.evaluate(computedStyle)

  expect(styles.borderColor).toBe(`rgb(0, 0, 255)`)
  expect(styles.borderWidth).toBe(`10px`)
})
