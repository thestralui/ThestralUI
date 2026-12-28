import { test, expect } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const slottedGroup: typeof import('./MenuSlotBrowser')
const load = browserCase('./MenuSlotBrowser.tsx', 'slottedGroup')
test.beforeEach(async ({ page }) => {
  await load(page)
  await page.evaluate(() => slottedGroup.render())
})
test('roving groups respect web event mapping and style exclusions for a slotted host', async ({
  page,
}) => {
  await page.locator('#enabled').click()
  expect.soft(await page.evaluate(() => slottedGroup.presses)).toEqual(['group'])
  expect(
    await page.locator('#group').evaluate((el) => getComputedStyle(el).backgroundColor)
  ).toBe('rgba(0, 0, 0, 0)')
})
test('a child tabIndex cannot make an excluded roving item tabbable', async ({
  page,
}) => {
  await page.locator('#enabled').focus()
  await expect(page.locator('#enabled')).toHaveAttribute('tabindex', '0')
  await expect(page.locator('#disabled')).toHaveAttribute('tabindex', '-1')
})
