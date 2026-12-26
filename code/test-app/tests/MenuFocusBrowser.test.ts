import { browserCase } from './mountBrowserCase'
import { test, expect, type Page } from '@playwright/test'
declare const focusMenu: typeof import('./MenuFocusBrowser')
const load = browserCase('./MenuFocusBrowser.tsx', 'focusMenu')
async function ready(page: Page, mode: Parameters<typeof focusMenu.render>[0]) {
  await load(page)
  await page.evaluate((mode) => focusMenu.render(mode), mode)
  await page.locator(mode === 'triggerless' ? '#outside' : '#trigger').press('Enter')
  await expect(page.getByRole('menu')).toBeVisible()
  await page.getByRole('menuitem').focus()
}
test('a rejected outside request does not disable restoration on a later Escape', async ({
  page,
}) => {
  await ready(page, 'outside')
  await page
    .locator('#outside')
    .dispatchEvent('pointerdown', { button: 0, isPrimary: true, pointerType: 'mouse' })
  await expect.poll(() => page.evaluate(() => focusMenu.changes)).toContain('menu false')
  await expect(page.getByRole('menu')).toBeVisible()
  await page.getByRole('menuitem').press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(page.locator('#trigger')).toBeFocused()
})
test('a triggerless panel omits missing labels and restores the previous focus', async ({
  page,
}) => {
  await ready(page, 'triggerless')
  expect.soft(await page.getByRole('menu').getAttribute('aria-labelledby')).toBeNull()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(page.locator('#outside')).toBeFocused()
})
test('opening a dialog from a menu never bounces focus via the old trigger', async ({
  page,
}) => {
  await ready(page, 'dialog')
  await page.getByRole('menuitem').press('Enter')
  const input = page.getByRole('textbox')
  await expect(input).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('#trigger')).toBeFocused()
  expect(
    await page.evaluate(
      () =>
        focusMenu.changes
          .slice(focusMenu.changes.indexOf('selected'))
          .filter((e) => e === 'trigger').length
    )
  ).toBe(1)
})
