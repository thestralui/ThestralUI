import { test, expect } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const menuBrowser: typeof import('./MenuBrowser')
const load = browserCase('./MenuBrowser.tsx', 'menuBrowser')

test.beforeEach(async ({ page }) => {
  await load(page)
})

test('roving arrows follow an RTL document without a direction provider', async ({
  page,
}) => {
  await page.evaluate(() => menuBrowser.direction())
  await page.locator('#one').focus()
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('#two')).toBeFocused()
})

test('default RTL placement aligns the right edges of trigger and panel', async ({
  page,
}) => {
  await page.evaluate(() => menuBrowser.aligned())
  const button = page.getByRole('button', { includeHidden: true })
  const panel = page.getByRole('menu')
  await expect(panel).toBeVisible()
  const edge = await button.evaluate((node) => node.getBoundingClientRect().right)
  await expect
    .poll(() => panel.evaluate((node) => node.getBoundingClientRect().right))
    .toBeCloseTo(edge, 0)
})
