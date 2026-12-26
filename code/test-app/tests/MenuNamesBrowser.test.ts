import { test, expect, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const names: typeof import('./MenuNamesBrowser')
const load = browserCase('./MenuNamesBrowser.tsx', 'names')

async function open(page: Page, mode: Parameters<typeof names.render>[0]) {
  await load(page)
  await page.evaluate((mode) => names.render(mode), mode)
  await page
    .getByRole('button', { name: mode === 'shared' ? 'Edit' : 'File' })
    .press('ArrowDown')
  await expect(page.getByRole('menu')).toBeVisible()
}

test('a shared menu names itself from the unique ID of its active trigger', async ({
  page,
}) => {
  await open(page, 'shared')
  const ids = await page
    .getByRole('button')
    .evaluateAll((nodes) => nodes.map((node) => node.id))
  expect(new Set(ids).size).toBe(2)
  expect(await page.getByRole('menu').getAttribute('aria-labelledby')).toBe(ids[1])
  await expect(page.getByRole('menu')).toHaveAccessibleName('Edit')
})
test('a custom panel and slotted trigger reference each other', async ({ page }) => {
  await open(page, 'custom')
  expect(await page.locator('#source').getAttribute('aria-controls')).toBe('commands')
  expect(await page.locator('#commands').getAttribute('aria-labelledby')).toBe('source')
})
test('an icon-only item falls back to textValue without overriding an explicit accessible name', async ({
  page,
}) => {
  await open(page, 'items')
  expect(await page.getByRole('menuitem', { name: 'Print' }).count()).toBe(1)
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeVisible()
})
test('a menu label names its containing group', async ({ page }) => {
  await open(page, 'items')
  expect(await page.getByRole('group', { name: 'Tools' }).count()).toBe(1)
})
test('a menu radio group exposes the boundary of its exclusive choices', async ({
  page,
}) => {
  await open(page, 'items')
  const group = page.getByRole('group', { name: 'Theme' })
  expect(await group.count()).toBe(1)
  await expect(group.getByRole('menuitemradio')).toHaveCount(2)
})
