import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const counter: typeof import('./ReanimatedPressBrowser')
const load = browserCase('./ReanimatedPressBrowser.tsx', 'counter', {
  reactNativeWeb: true,
})

test('a Reanimated View exposes the same keyboard button as its underlying host', async ({
  page,
}) => {
  await load(page)
  await page.evaluate(() => counter.mount())
  const action = page.locator('#action')
  await expect(action).toHaveRole('button')
  await expect(action).toHaveJSProperty('tabIndex', 0)
  await page.locator('#previous').focus()
  await page.keyboard.press('Tab')
  await expect(action).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(action).toHaveText('Count 1')
  await page.keyboard.press('Space')
  await expect(action).toHaveText('Count 2')
})
