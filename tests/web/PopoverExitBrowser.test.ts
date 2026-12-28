import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const exits: typeof import('./PopoverExitBrowser')
const load = browserCase('./PopoverExitBrowser.tsx', 'exits')
test('an exiting popover releases focus, Escape and the page before its fade finishes', async ({
  page,
}) => {
  await load(page)
  await page.evaluate(() => exits.render(false))
  await page.locator('#trigger').focus()
  await page.evaluate(() => exits.render(true))
  await expect(page.locator('#inside')).toBeFocused()
  await expect(page.locator('html')).toHaveCSS('overflow', 'hidden')
  await page.evaluate(() => exits.render(false))
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        requestAnimationFrame(() => requestAnimationFrame(() => done()))
      })
  )
  await expect(page.locator('#inside')).toBeAttached()
  const returned = await page.evaluate(() => document.activeElement?.id)
  await page.locator('#outside').focus()
  await page.keyboard.press('Escape')
  expect(
    await page.evaluate(() => [
      document.activeElement?.id,
      getComputedStyle(document.documentElement).overflow,
      exits.events,
    ])
  ).toEqual(['outside', 'visible', []])
  expect(returned).toBe('trigger')
})
