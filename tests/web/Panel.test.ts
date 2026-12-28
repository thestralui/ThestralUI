import { expect, test, type Page } from '@playwright/test'
import { tabStopKey } from '../a11y/keys'
import { browserCase } from './mountBrowserCase'
declare const panels: typeof import('./PanelBrowser')
const load = browserCase('./PanelBrowser.tsx', 'panels')

test.use({ viewport: { width: 970, height: 470 } })
async function show(page: Page, mode: string) {
  await load(page)
  await page.evaluate((m) => panels.show(m), mode)
  if (mode === 'hover') {
    await page.locator('#editor').focus()
    await page.locator('#trigger').hover()
  } else if (mode === 'script') {
    // A programmatic opening restores the element that actually had focus.
    // Clicking a button in Safari does not give it focus.
    const opener = page.locator('#launch')
    await opener.focus()
    await expect(opener).toBeFocused()
    await page.keyboard.press('Enter')
  } else await page.locator('#trigger').click()
  return page.locator('[role=dialog]')
}
test('ordinary panels have a name and allow Tab to leave', async ({ page }) => {
  await show(page, 'plain')
  await expect(page.getByRole('dialog', { name: 'Route actions' })).toBeVisible()
  await expect(page.locator('#first')).toBeFocused()
  await page.locator('#end').focus()
  await page.keyboard.press(tabStopKey(page, 'Tab'))
  await expect(page.locator('#first')).not.toBeFocused()
})
test('a trapped panel exposes its modality and isolates the background', async ({
  page,
}) => {
  const panel = await show(page, 'modal')
  await expect(panel).toHaveAttribute('aria-modal', 'true')
  await expect(
    page.locator('#outside').locator('xpath=ancestor-or-self::*[@inert]').first()
  ).toHaveCount(1)
  await expect(page.locator('#first')).toBeFocused()
  await page.locator('#end').focus()
  await page.keyboard.press(tabStopKey(page, 'Tab'))
  await expect(page.locator('#first')).toBeFocused()
  await page.keyboard.press(tabStopKey(page, 'Shift+Tab'))
  await expect(page.locator('#end')).toBeFocused()
  await page.locator('#end').click()
  await expect(page.locator('#trigger')).toBeFocused()
})
test('an explicitly trapped nested panel loops both ways and restores its own opener', async ({
  page,
}) => {
  await show(page, 'nested')
  await page.locator('#child-trigger').click()
  await expect(page.locator('#child-first')).toBeFocused()
  await page.keyboard.press(tabStopKey(page, 'Tab'))
  await expect(page.locator('#child-end')).toBeFocused()
  await page.keyboard.press(tabStopKey(page, 'Tab'))
  await expect(page.locator('#child-first')).toBeFocused()
  await page.keyboard.press(tabStopKey(page, 'Shift+Tab'))
  await expect(page.locator('#child-end')).toBeFocused()
  await page.locator('#child-end').click()
  await expect(page.locator('#child-trigger')).toBeFocused()
})
test('a hover panel leaves focus in the editor', async ({ page }) => {
  const panel = await show(page, 'hover')
  await expect(panel).toBeVisible()
  await expect(page.locator('#editor')).toBeFocused()
})
test('a triggerless panel restores the actual opener', async ({ page }) => {
  const dialog = await show(page, 'script')
  await expect(dialog).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('#launch')).toBeFocused()

  // Keep the opener separate from the anchor and move focus into the panel.
  await page.evaluate(() => panels.show('anchored'))
  await page.locator('#launch').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#first')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('#launch')).toBeFocused()
})
test('a responsive panel aligns its logical end and exposes its actual control id', async ({
  page,
}) => {
  const panel = await show(page, 'rtl')
  await expect
    .poll(() => panel.evaluate((e) => Math.round(e.getBoundingClientRect().x)))
    .toBe(460)
  const id = await panel.getAttribute('id')
  expect(id).toBeTruthy()
  await expect(page.locator('#trigger')).toHaveAttribute('aria-controls', id!)
})
test('responsive panels honor the requested width, placement and anchor gap', async ({
  page,
}) => {
  const panel = await show(page, 'size')
  await expect
    .poll(() =>
      panel.evaluate((e) => {
        const box = e.getBoundingClientRect()
        return [box.width, Math.round(box.bottom)]
      })
    )
    .toEqual([230, 148])
})

test('responsive content can veto Escape and outside presses and observe focus', async ({
  page,
}) => {
  const panel = await show(page, 'responsive')
  await expect(page.locator('#first')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(panel).toBeVisible()
  await page.mouse.click(8, 8)
  await expect(panel).toBeVisible()
  await page.locator('#end').click()
  await expect(panel).toHaveCount(0)
  await expect
    .poll(() => page.evaluate(() => panels.events))
    .toEqual(['opened', 'escape-key', 'outside-press', 'pointer', 'closed'])
})
