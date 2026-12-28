import { test, expect } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const pointerMenu: typeof import('./MenuPointerBrowser')
const load = browserCase('./MenuPointerBrowser.tsx', 'pointerMenu')

test.beforeEach(async ({ page }) => {
  await load(page)
  await expect(page.getByRole('menuitem')).toHaveCount(2)
})

test('secondary pointer releases never execute the command under the pointer', async ({
  page,
}) => {
  const rows = page.getByRole('menuitem')
  const pointer = { pointerType: 'mouse', pointerId: 7, button: 2, isPrimary: true }
  await rows.first().dispatchEvent('pointerdown', { ...pointer, buttons: 2 })
  await rows.last().dispatchEvent('pointerup', pointer)
  expect(await page.evaluate(() => pointerMenu.selections)).toEqual([])
})

test('a canceled drag does not block the next drag into its starting row', async ({
  page,
}) => {
  const rows = page.getByRole('menuitem')
  const pointer = { pointerType: 'mouse', pointerId: 3, button: 0, isPrimary: true }
  await rows.last().dispatchEvent('pointerdown', { ...pointer, buttons: 1 })
  await rows.last().dispatchEvent('pointercancel', pointer)
  await rows.first().dispatchEvent('pointerdown', { ...pointer, buttons: 1 })
  await rows.last().dispatchEvent('pointerup', pointer)
  expect(await page.evaluate(() => pointerMenu.selections)).toEqual(['Second'])
})

test('releasing the opening press without dragging never selects a newly appeared row', async ({
  page,
}) => {
  await page.getByRole('menuitem').first().dispatchEvent('pointerup', {
    pointerType: 'mouse',
    pointerId: 1,
    isPrimary: true,
    button: 0,
  })
  expect(await page.evaluate(() => pointerMenu.selections)).toEqual([])
})
