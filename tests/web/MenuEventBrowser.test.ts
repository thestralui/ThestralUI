import { expect, test, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const eventMenu: typeof import('./MenuEventBrowser')
const load = browserCase('./MenuEventBrowser.tsx', 'eventMenu')
async function ready(page: Page, mode: Parameters<typeof eventMenu.render>[0]) {
  await load(page)
  await page.evaluate((mode) => eventMenu.render(mode), mode)
  if (mode !== 'tabs') await expect(page.locator('#trigger')).toBeAttached()
}
test('Enter on an anchor tab preserves native link activation', async ({ page }) => {
  await ready(page, 'tabs')
  await page.getByRole('tab', { name: 'History' }).press('Enter')
  expect(await page.evaluate(() => eventMenu.events)).toEqual(['followed'])
  expect(await page.evaluate(() => location.hash)).toBe('#history')
  expect(await page.evaluate(() => eventMenu.trustedNavigation)).toBe(true)
})
test('leaving the panel clears its typeahead buffer', async ({ page }) => {
  await ready(page, 'nonmodal')
  await page.locator('#open').press('a')
  await expect(page.locator('#archive')).toBeFocused()
  await page.locator('#outside').focus()
  await page.locator('#open').press('b')
  await expect(page.locator('#browse')).toBeFocused()
})
test('secondary and modified primary pointer presses cannot toggle a dropdown', async ({
  page,
}) => {
  await ready(page, 'menu')
  const trigger = page.locator('#trigger')
  for (const props of [
    { button: 2 },
    { button: 1 },
    { button: 0, ctrlKey: true },
    { button: 0, altKey: true },
    { button: 0, metaKey: true },
    { button: 0, shiftKey: true },
  ]) {
    await trigger.dispatchEvent('pointerdown', {
      pointerType: 'mouse',
      isPrimary: true,
      ...props,
    })
    await trigger.dispatchEvent('click', { detail: 0, ...props })
  }
  expect(await page.evaluate(() => eventMenu.events)).toEqual([])
  await trigger.dispatchEvent('click', { detail: 0, button: 0 })
  expect(await page.evaluate(() => eventMenu.events)).toEqual(['open'])
})
test('disabling a trigger cancels its pending hover request', async ({ page }) => {
  await ready(page, 'hover')
  const more = page.getByText('More')
  await more.dispatchEvent('pointermove', {
    pointerType: 'mouse',
    clientX: 5,
    clientY: 8,
  })
  await page.evaluate(() => eventMenu.render('hover', true))
  await page.waitForTimeout(160)
  expect(await page.evaluate(() => eventMenu.events)).toEqual([])
})

test('a modal menu keeps wheel scrolling out of the page behind it', async ({ page }) => {
  await ready(page, 'modal')
  await expect(page.getByRole('menu')).toBeVisible()
  await page.mouse.move(600, 300)
  await page.mouse.wheel(0, 250)
  await page.waitForTimeout(100)
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('an explicitly modal grouped menu keeps outside interaction disabled', async ({
  page,
}) => {
  await ready(page, 'group')
  await expect(page.getByRole('menu')).toBeVisible()
  expect(await page.locator('#outside').evaluate((el) => !!el.closest('[inert]'))).toBe(
    true
  )
})

test('a nonmodal menu accepts command clicks without covering the surrounding page', async ({
  page,
}) => {
  await ready(page, 'nonmodal')
  const item = page.getByRole('menuitem', { name: 'Archive' })
  await expect(item).toBeVisible()
  await expect
    .poll(() =>
      item.evaluate((el) => {
        const rect = el.getBoundingClientRect()
        return el.contains(
          document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
        )
      })
    )
    .toBe(true)
  await item.click()
  expect(await page.evaluate(() => eventMenu.events)).toEqual(['close'])
  await page.mouse.move(600, 300)
  await page.mouse.wheel(0, 250)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
})
