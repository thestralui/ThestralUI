import { expect, test, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const commands: typeof import('./MenuCommandOrder')
const load = browserCase('./MenuCommandOrder.tsx', 'commands')

async function open(page: Page, mode: Parameters<typeof commands.render>[0]) {
  await load(page)
  await page.evaluate((value) => commands.render(value), mode)
  await page.locator('#trigger').press('Enter')
  await expect(page.locator('#command')).toBeVisible()
  await expect
    .poll(() => page.locator('#target').evaluate((el) => !!el.closest('[inert]')))
    .toBe(true)
}

test('a selection can synchronously focus an existing field before the close notification', async ({
  page,
}) => {
  await open(page, 'existing')
  await page.locator('#command').click()
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(page.locator('#target')).toBeFocused()
  expect(await page.evaluate(() => commands.events)).toEqual([
    'press',
    'focused',
    'select',
    'close',
  ])
})
test('a nested command releases only its own modal isolation', async ({ page }) => {
  await open(page, 'nested')
  await page.locator('#command').press('Enter')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(page.locator('#target')).toBeFocused()
  expect(await page.evaluate(() => commands.events)).toEqual([
    'press',
    'isolated',
    'focused',
    'select',
    'close',
  ])
})
test('canceling a selection restores menu isolation and leaves the command focused', async ({
  page,
}) => {
  await open(page, 'cancel')
  await page.locator('#command').press('Enter')
  await expect(page.getByRole('menu')).toBeVisible()
  await expect
    .poll(() => page.locator('#target').evaluate((el) => !!el.closest('[inert]')))
    .toBe(true)
  await expect(page.locator('#command')).toBeFocused()
  expect(await page.evaluate(() => commands.events)).toEqual([
    'press',
    'focused',
    'select',
  ])
})
test('a disabled command never invokes the selection handlers', async ({ page }) => {
  await open(page, 'disabled')
  await page.locator('#command').evaluate((el) => (el as HTMLElement).click())
  expect(await page.evaluate(() => commands.events)).toEqual([])
  await expect(page.getByRole('menu')).toBeVisible()
  expect(await page.locator('#target').evaluate((el) => !!el.closest('[inert]'))).toBe(
    true
  )
})
