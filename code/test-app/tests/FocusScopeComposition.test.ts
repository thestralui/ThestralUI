import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const scope: typeof import('./FocusScopeBrowser')

const load = browserCase('./FocusScopeBrowser.tsx', 'scope')
test('asChild applies the focus boundary directly to the child', async ({ page }) => {
  await load(page)
  await page.evaluate(() => scope.render({ asChild: true, trapped: true, loop: true }))
  expect(await page.evaluate(() => scope.nodes.host.firstElementChild?.id)).toBe(
    'content'
  )
  await page.locator('#last').focus()
  await page.keyboard.press('Tab')
  await expect(page.locator('#first')).toBeFocused()
})
