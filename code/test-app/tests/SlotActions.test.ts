import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const slots: typeof import('./SlotActionsBrowser')
const load = browserCase('./SlotActionsBrowser.tsx', 'slots')
test.beforeEach(async ({ page }) => {
  await load(page)
  await page.evaluate(() => slots.show())
})
test('DOM slots retain the full activation sequence through styled wrappers', async ({
  page,
}) => {
  await page.locator('#direct').click()
  await page.locator('#hover').hover()
  await page.locator('#wrapped').click()
  expect(await page.evaluate(() => slots.log)).toEqual([
    'start',
    'end',
    'click',
    'hover',
    'leave',
    'wrapped',
  ])
})
test('a direct Slot recognizes a hold and cancels the following click', async ({
  page,
}) => {
  await page.locator('#slot').hover()
  await page.mouse.down()
  await expect.poll(() => page.evaluate(() => slots.log)).toEqual(['hold'])
  await page.mouse.up()
  expect(await page.evaluate(() => slots.log)).toEqual(['hold'])
})
test('the target role, owner id and both descriptions survive composition', async ({
  page,
}) => {
  await expect(page.getByRole('tab', { selected: true })).toHaveId('selected')
  await expect(page.locator('#selected')).not.toHaveAttribute('aria-pressed')
  await expect(page.locator('#desc')).toHaveAccessibleDescription('Required Full name')
  await expect(page.locator('#controlled')).toHaveText('More')
})
test('a child style wins even if its class was inserted before the slot style', async ({
  page,
}) => {
  await expect(page.locator('#colored')).toHaveCSS('background-color', 'rgb(0, 128, 128)')
})
test('active links have a real destination and disabled links cannot navigate', async ({
  page,
}) => {
  for (const name of ['Map', 'Trips', 'Link'])
    await expect(page.getByRole('link', { name, exact: true })).toHaveCount(1)
  await expect(page.locator('#five')).toHaveAttribute('href', '#five')
  for (const id of ['disabled', 'three', 'four'])
    await expect(page.locator('#' + id)).not.toHaveAttribute('href')
})
test('disabled controls never enter hover or press colors', async ({ page }) => {
  const surface = page.locator('#surface')
  await surface.hover()
  await expect(surface).toHaveCSS('background-color', 'rgb(255, 0, 0)')
  await page.mouse.down()
  await expect(surface).toHaveCSS('background-color', 'rgb(255, 0, 0)')
  await page.mouse.up()
})
test.describe('hybrid input', () => {
  test.use({ hasTouch: true })

  test('a mouse pointerdown starts a new contact immediately after touch', async ({
    page,
  }) => {
    const contact = page.locator('#contact')
    await contact.tap()
    expect(await page.evaluate(() => slots.log)).toEqual(['contact'])
    await contact.click()
    expect(await page.evaluate(() => slots.log)).toEqual(['contact', 'contact'])
  })

  test('a fresh mouse press also works without sourceCapabilities', async ({ page }) => {
    const contact = page.locator('#contact')
    await contact.tap()
    expect(await page.evaluate(() => slots.log)).toEqual(['contact'])
    await contact.evaluate((element) => {
      const down = { bubbles: true, button: 0, buttons: 1 }
      element.dispatchEvent(
        new PointerEvent('pointerdown', { ...down, pointerType: 'mouse' })
      )
      element.dispatchEvent(new MouseEvent('mousedown', down))
      element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }))
    })
    expect(await page.evaluate(() => slots.log)).toEqual(['contact', 'contact'])
  })
})
