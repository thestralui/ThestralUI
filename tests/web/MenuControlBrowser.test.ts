import { test, expect } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const controlMenu: typeof import('./MenuControlBrowser')
const load = browserCase('./MenuControlBrowser.tsx', 'controlMenu')

test.beforeEach(async ({ page }) => {
  await load(page)
})

test('a persistent portal releases its focus guards as soon as the menu closes', async ({
  page,
}) => {
  await page.evaluate(() => controlMenu.controlled(true))
  const guards = page.locator('[data-thestralui-focus-guard]')
  await expect(guards).toHaveCount(2)
  await page.evaluate(() => controlMenu.controlled(false))
  await expect(guards).toHaveCount(0)
})

test('a retained closed panel cannot receive clicks or keyboard focus', async ({
  page,
}) => {
  await page.evaluate(() => controlMenu.controlled(true))
  await expect(page.getByRole('menu')).toBeVisible()
  await page.evaluate(() => controlMenu.controlled(false))
  const panel = page.locator('[role="menu"]')
  await expect(panel).toBeAttached()
  await expect(page.getByRole('menu')).toHaveCount(0)
  const hidden = await panel.evaluate((el) => {
    const item = el.querySelector<HTMLElement>('[role="menuitem"]')!
    item.focus()
    const rect = item.getBoundingClientRect()
    return {
      focus: item === document.activeElement,
      hit: el.contains(document.elementFromPoint(rect.x + 1, rect.y + 1)),
    }
  })
  expect(hidden).toEqual({ focus: false, hit: false })
})

test('an owner that rejects a close keeps exclusive control of its menubar', async ({
  page,
}) => {
  await page.evaluate(() => controlMenu.handoff())
  await expect(page.getByText('Open')).toBeVisible()
  await page.getByRole('menuitem', { name: 'Edit' }).press('ArrowDown')
  await expect(page.getByText('Open')).toBeVisible()
  await expect(page.getByRole('menu')).toHaveCount(1)
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toHaveAttribute(
    'aria-expanded',
    'false'
  )
})

test('a menu in its exit transition releases Escape to the dialog beneath', async ({
  page,
}) => {
  await page.evaluate(() => controlMenu.dialogMenu(false))
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.evaluate(() => controlMenu.dialogMenu(true))
  const panel = page.locator('[role="menu"]')
  await expect(panel).toBeVisible()
  await page.evaluate(() => controlMenu.dialogMenu(false))
  await expect(panel).toBeAttached()
  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => controlMenu.dismissed)).toEqual([false])
})
