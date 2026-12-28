import { expect, test, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const ctx: typeof import('./MenuContextBrowser')
const load = browserCase('./MenuContextBrowser.tsx', 'ctx')
async function ready(page: Page, mode: Parameters<typeof ctx.render>[0]) {
  await load(page)
  await page.evaluate((mode) => ctx.render(mode), mode)
  const trigger = page.getByTestId('trigger')
  await expect(trigger).toBeAttached()
  return trigger
}
test('a slotted context trigger preserves its button host', async ({ page }) => {
  const trigger = await ready(page, 'button')
  expect(await trigger.evaluate((el) => el.tagName)).toBe('BUTTON')
})
test('a nested context trigger owns its right click', async ({ page }) => {
  const trigger = await ready(page, 'nested')
  await trigger.click({ button: 'right' })
  expect(await page.evaluate(() => ctx.events)).toEqual(['open'])
  await expect(page.getByText('Rename')).toBeVisible()
})
test('a default context trigger can be reached, opened and restored from the keyboard', async ({
  page,
}) => {
  const trigger = await ready(page, 'default')
  await page.keyboard.press('Tab')
  expect(await trigger.evaluate((el) => el === document.activeElement)).toBe(true)
  await page.keyboard.press('Shift+F10')
  await expect(page.getByRole('menu')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})
test('closing a context menu does not override an outside focus choice', async ({
  page,
}) => {
  const trigger = await ready(page, 'outside')
  await trigger.click({ button: 'right' })
  await expect(page.getByRole('menu')).toBeVisible()
  const outside = page.locator('#outside')
  await outside.focus()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
  expect(await outside.evaluate((el) => el === document.activeElement)).toBe(true)
})
test('scrolling an unrelated list keeps the virtual context anchor open', async ({
  page,
}) => {
  const trigger = await ready(page, 'scroll')
  await trigger.click({ button: 'right' })
  await expect(page.getByRole('menu')).toBeVisible()
  await page.locator('#list').evaluate(
    (el) =>
      new Promise<void>((resolve) => {
        el.addEventListener('scroll', () => requestAnimationFrame(() => resolve()), {
          once: true,
        })
        el.scrollTop = 30
      })
  )
  expect(await page.evaluate(() => ctx.events)).toEqual(['open'])
})
for (const movement of [0, 2]) {
  test(
    'touch hold with ' +
      movement +
      'px movement opens once and consumes the following click',
    async ({ page }) => {
      const trigger = await ready(page, 'touch')
      const pointer = {
        pointerId: 4,
        pointerType: 'touch',
        isPrimary: true,
        button: 0,
        clientX: 12,
        clientY: 16,
      }
      await trigger.dispatchEvent('pointerdown', { ...pointer, buttons: 1 })
      if (movement)
        await trigger.dispatchEvent('pointermove', {
          ...pointer,
          clientX: 12 + movement,
          buttons: 1,
        })
      await page.waitForTimeout(760)
      await trigger.dispatchEvent('pointerup', pointer)
      await trigger.dispatchEvent('click', { detail: 1 })
      expect(await page.evaluate(() => ctx.events)).toEqual(['open'])
      await trigger.dispatchEvent('click', { detail: 1 })
      expect(await page.evaluate(() => ctx.events)).toEqual(['open', 'click'])
    }
  )
}
