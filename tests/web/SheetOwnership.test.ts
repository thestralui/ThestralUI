import { expect, test } from '@playwright/test'
import { tabStopKey } from '../a11y/keys'
import { browserCase } from './mountBrowserCase'
declare const sheets: typeof import('./SheetOwnership')
const load = browserCase('./SheetOwnership.tsx', 'sheets')
test.beforeEach(async ({ page }) => {
  await load(page)
})
test('closed inline controls are excluded from Tab and obey unmountChildrenWhenHidden', async ({
  page,
}) => {
  await page.evaluate(() => sheets.render(false))
  await expect(page.locator('#inside')).toBeAttached()
  await page.locator('#before').focus()
  await page.keyboard.press(tabStopKey(page, 'Tab'))
  await expect(page.locator('#after')).toBeFocused()
  await page.evaluate(() => sheets.render(false, true))
  await expect(page.locator('#inside')).toHaveCount(0)
})
test('simultaneous nested modal sheets dismiss the innermost first', async ({ page }) => {
  await page.evaluate(() => sheets.render(true, false, true))
  await expect(page.locator('#nested')).toBeAttached()
  await page.keyboard.press('Escape')
  await expect.poll(() => page.evaluate(() => sheets.events)).toEqual(['inner'])
})

test('the inline sheet background stops at the sheet edge', async ({ page }) => {
  await page.evaluate(() => sheets.render(true))
  await expect(page.locator('[data-sheet-background]')).toHaveCSS('bottom', '0px')
})
