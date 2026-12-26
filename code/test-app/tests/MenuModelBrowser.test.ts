import { test, expect, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const menuModel: typeof import('./MenuModelBrowser')
const load = browserCase('./MenuModelBrowser.tsx', 'menuModel')
async function ready(page: Page, mode: Parameters<typeof menuModel.render>[0]) {
  await load(page)
  await page.evaluate((mode) => menuModel.render(mode), mode)
  await expect(page.getByRole('menu').first()).toBeVisible()
  if (mode === 'group' || mode === 'nested') return
  if (mode !== 'tall' || !(await page.locator('#sub').count()))
    await page.locator('#more').press('ArrowRight')
  await expect(page.locator('#sub')).toBeVisible()
}
test('a vertically mounted submenu exposes its actual opening side', async ({ page }) => {
  await ready(page, 'vertical')
  expect(await page.locator('#sub').getAttribute('data-side')).toBe('bottom')
})
test('an independent trigger in a menubar panel is outside the list of top-level menus', async ({
  page,
}) => {
  await ready(page, 'group')
  const inside = page.locator('#inside')
  expect(await inside.getAttribute('role')).toBe('button')
  await inside.press('Enter')
  await expect(page.getByText('Copy')).toBeVisible()
  await expect(page.getByRole('menu')).toHaveCount(2)
})
test('a nested button handles its own Enter and Space without executing the row', async ({
  page,
}) => {
  await ready(page, 'nested')
  const button = page.getByRole('button', { name: 'Open preview' })
  await button.press('Enter')
  await button.press('Space')
  expect(await page.evaluate(() => menuModel.changes)).toEqual(['button', 'button'])
})
test('a submenu allows onInteractOutside to veto a focus dismissal', async ({ page }) => {
  await ready(page, 'veto')
  await page.getByText('Option 2').focus()
  await page.locator('#next').focus()
  await expect
    .poll(() => page.evaluate(() => menuModel.changes.includes('outside')))
    .toBe(true)
  expect(await page.evaluate(() => menuModel.changes)).not.toContain('sub false')
  await expect(page.locator('#sub')).toBeVisible()
})
test('a tall submenu fits in the visible viewport', async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 300 })
  await ready(page, 'tall')
  await expect
    .poll(() => page.locator('#sub').evaluate((el) => el.getBoundingClientRect().bottom))
    .toBeLessThanOrEqual(300)
})
test('a constrained submenu reveals its final command for keyboard and wheel users', async ({
  page,
}) => {
  await page.setViewportSize({ width: 480, height: 300 })
  await ready(page, 'tall')
  const panel = page.locator('#sub')
  const last = panel.getByRole('menuitem', { name: 'Option 45', exact: true })
  await panel.press('End')
  await expect(last).toBeFocused()
  await expect(last).toBeInViewport()
  await panel.press('Home')
  const first = panel.getByRole('menuitem', { name: 'Option 1', exact: true })
  await expect(first).toBeFocused()
  await expect(first).toBeInViewport()
  await panel.hover({ position: { x: 40, y: 36 } })
  await page.mouse.wheel(0, 1200)
  await expect(last).toBeInViewport()
})

for (const mode of ['vertical', 'sibling'] as const) {
  test(
    mode === 'vertical'
      ? 'vertical travel protects the submenu across another row'
      : 'removing a different trigger preserves an active submenu grace period',
    async ({ page }) => {
      await ready(page, mode)
      const more = page.locator('#more')
      await more.focus()
      const open = await page.evaluate((mode) => {
        const trigger = document.getElementById('more')!
        const origin = trigger.getBoundingClientRect()
        const sibling = document.getElementById('next')!
        const target = document.getElementById('sub')!.getBoundingClientRect()
        const x = origin.left + origin.width * 0.5
        const y = origin.bottom - 1
        const fire = (el: Element, name: string, clientX: number, clientY: number) =>
          el.dispatchEvent(
            new PointerEvent(name, {
              bubbles: true,
              cancelable: true,
              pointerType: 'mouse',
              clientX,
              clientY,
            })
          )
        fire(
          trigger,
          'pointermove',
          mode === 'vertical' ? x + 5 : x - 10,
          mode === 'vertical' ? y - 12 : y
        )
        fire(trigger, 'pointermove', x, y)
        fire(trigger, 'pointerout', x, y)
        return {
          x,
          y,
          dx: (target.left + target.width * 0.5 - x) * 0.16,
          dy: (target.top + target.height * 0.5 - y) * 0.16,
          id: sibling.id,
          mode,
        }
      }, mode)
      if (mode === 'sibling')
        await page.locator('#remove').evaluate((el: HTMLElement) => el.click())
      await page.evaluate(({ x, y, dx, dy, id }) => {
        document.getElementById(id)!.dispatchEvent(
          new PointerEvent('pointermove', {
            bubbles: true,
            cancelable: true,
            pointerType: 'mouse',
            clientX: x + dx,
            clientY: y + dy,
          })
        )
      }, open)
      expect(
        await page.locator('#next').evaluate((el) => el === document.activeElement)
      ).toBe(false)
      await expect(page.locator('#sub')).toBeVisible()
    }
  )
}

test('a modal menu allows wheel scrolling inside its portaled submenu only', async ({
  page,
}) => {
  await load(page)
  await page.evaluate(() => menuModel.renderModalSubmenu())
  await page.getByRole('menuitem', { name: 'More' }).press('ArrowRight')
  const panel = page.locator('#choices')
  await expect(panel).toBeVisible()
  const last = panel.getByRole('menuitem', { name: 'Choice 25' })
  await expect(last).not.toBeInViewport()
  await panel.hover({ position: { x: 40, y: 40 } })
  await page.mouse.wheel(0, 900)
  await expect(last).toBeInViewport()
  await page.mouse.move(700, 700)
  await page.mouse.wheel(0, 250)
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
})
