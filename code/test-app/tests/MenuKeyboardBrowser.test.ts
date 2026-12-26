import { expect, test, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const keyboardMenu: typeof import('./MenuKeyboardBrowser')
const load = browserCase('./MenuKeyboardBrowser.tsx', 'keyboardMenu')

async function ready(
  page: Page,
  mode: Parameters<typeof keyboardMenu.render>[0] = 'items'
) {
  await load(page)
  await page.evaluate((mode) => keyboardMenu.render(mode), mode)
  if (mode === 'items') await expect(page.locator('#first')).toBeVisible()
  if (mode === 'submenu') {
    await expect(page.getByText('More')).toBeVisible()
    await page.evaluate(() => keyboardMenu.render('submenu', true))
    await expect(page.getByText('Notifications')).toBeVisible()
  }
}

test('the default menu trigger is tabbable and accepts a click from assistive technology', async ({
  page,
}) => {
  await ready(page, 'trigger')
  const button = page.getByRole('button')
  await page.keyboard.press('Tab')
  expect.soft(await button.evaluate((el) => el === document.activeElement)).toBe(true)
  await button.evaluate((el) => (el as HTMLElement).click())
  await expect(page.getByRole('menu')).toBeVisible()
})

test('the menubar gives its tab stop to an enabled sibling when the first is disabled', async ({
  page,
}) => {
  await ready(page, 'group')
  const triggers = page.getByRole('menuitem')
  await expect(triggers.first()).toHaveAttribute('tabindex', '0')
  await page.evaluate(() => keyboardMenu.render('group', true))
  await expect(triggers.last()).toHaveAttribute('tabindex', '0')
  await expect(triggers.first()).toHaveAttribute('tabindex', '-1')
})

test('Escape keeps focus in a submenu when its controlled owner declines to close', async ({
  page,
}) => {
  await ready(page, 'submenu')
  const item = page.getByRole('menuitemcheckbox')
  await item.focus()
  await page.getByText('More').evaluate((trigger) => {
    trigger.addEventListener('focus', () => trigger.setAttribute('data-focused', 'yes'))
  })
  await page.keyboard.press('Escape')
  expect(await page.getByText('More').getAttribute('data-focused')).toBeNull()
  expect(await page.evaluate(() => keyboardMenu.changes)).toContain(false)
  await expect(item).toBeFocused()
})

test('keyboard entry into an open submenu starts on its first checkbox', async ({
  page,
}) => {
  await ready(page, 'submenu')
  await page.getByText('More').press('ArrowRight')
  await expect(page.getByRole('menuitemcheckbox')).toBeFocused()
})

test('Home and End use visible commands in the current menu', async ({ page }) => {
  await ready(page)
  const panel = page.getByRole('menu')
  await panel.press('Home')
  await expect(page.locator('#first')).toBeFocused()
  await panel.press('End')
  await expect(page.locator('#zoom')).toBeFocused()
})

test('typeahead skips a hidden match and finds the visible command', async ({ page }) => {
  await ready(page)
  await page.locator('#first').press('z')
  await expect(page.locator('#zoom')).toBeFocused()
})

test('typeahead cycles by command identity even when translated labels match', async ({
  page,
}) => {
  await ready(page)
  await page.locator('#a').press('a')
  await expect(page.locator('#b')).toBeFocused()
  await page.keyboard.press('a')
  await expect(page.locator('#a')).toBeFocused()
})

test('typeahead reads a translated descendant after a child-only update', async ({
  page,
}) => {
  await ready(page)
  await page.getByText('Old').dispatchEvent('dblclick')
  await expect(page.locator('#translated')).toHaveText('Translated')
  await page.locator('#first').press('t')
  await expect(page.locator('#translated')).toBeFocused()
})

test('menu typeahead handles whole code points and leaves IME composition alone', async ({
  page,
}) => {
  await ready(page)
  const start = page.locator('#first')
  await start.focus()
  await start.dispatchEvent('keydown', { key: 'a', isComposing: true })
  await start.dispatchEvent('keydown', { key: '🐘' })
  await expect(page.locator('#emoji')).toBeFocused()
})

test('a space inside a typeahead query cannot scroll the document', async ({ page }) => {
  await ready(page)
  await page.locator('#first').press('a')
  await expect(page.locator('#a')).toBeFocused()
  const scroll = await page
    .locator('#a')
    .evaluate((node) =>
      node.dispatchEvent(
        new KeyboardEvent('keydown', { key: ' ', cancelable: true, bubbles: true })
      )
    )
  expect(scroll).toBe(false)
})

test('an embedded editor keeps its input and Tab key', async ({ page }) => {
  await ready(page)
  const input = page.getByRole('textbox')
  await input.focus()
  await input.press('a')
  expect(
    await input.evaluate((node) =>
      node.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', cancelable: true, bubbles: true })
      )
    )
  ).toBe(true)
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('a')
})

test('a focused menu scroll view sends ArrowDown to its first command', async ({
  page,
}) => {
  await ready(page, 'scroll')
  await page.getByTestId('scroll').press('ArrowDown')
  await expect(page.getByRole('menuitem', { name: 'Copy' })).toBeFocused()
})
