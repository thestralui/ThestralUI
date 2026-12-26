import { test, expect, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const auditGroup: typeof import('./GroupAuditBrowser')
const load = browserCase('./GroupAuditBrowser.tsx', 'auditGroup')
const ready = async (page: Page, mode: Parameters<typeof auditGroup.render>[0]) => {
  await load(page)
  await page.evaluate((mode) => auditGroup.render(mode), mode)
}
test('Group.Item forwards presses to HTML controls alongside their own clicks', async ({
  page,
}) => {
  await ready(page, 'group')
  await page.getByRole('button', { name: 'Bold' }).click()
  expect(await page.evaluate(() => auditGroup.calls)).toEqual(['child', 'item'])
})
test('a named Group exposes a grouping role', async ({ page }) => {
  await ready(page, 'group')
  expect(await page.getByRole('group', { name: 'Formatting' }).count()).toBe(1)
})
test('a slotted responsive grid lays out columns on its section', async ({ page }) => {
  await ready(page, 'grid')
  expect(
    await page.locator('section#grid').evaluate((el) => getComputedStyle(el).display)
  ).toBe('grid')
})
test('an explicit responsive grid template wins over automatic columns', async ({
  page,
}) => {
  await ready(page, 'template')
  expect(
    await page.locator('#grid').evaluate((el) => getComputedStyle(el).gridTemplateColumns)
  ).toBe('100px 252px')
})
test('an unbroken toggle caption wraps inside its toolbar', async ({ page }) => {
  await ready(page, 'toggle')
  const dimensions = await page
    .locator('#toolbar')
    .evaluate((el) => [el.scrollWidth, el.clientWidth])
  expect(dimensions[0]).toBeLessThanOrEqual(dimensions[1])
})
test('an unbroken plain toggle caption wraps inside its toolbar', async ({ page }) => {
  await ready(page, 'plain')
  const dimensions = await page
    .locator('#toolbar')
    .evaluate((el) => [el.scrollWidth, el.clientWidth])
  expect(dimensions[0]).toBeLessThanOrEqual(dimensions[1])
})
test('buttons in disclosure, select and toggle triggers use a single button host', async ({
  page,
}) => {
  await ready(page, 'nested')
  expect(await page.locator('button button').allTextContents()).toEqual([])
  await expect(page.locator('button')).toHaveCount(5)
  await page.getByRole('button', { name: 'Slotted' }).click()
  await expect(page.getByRole('button', { name: 'Slotted' })).toHaveAttribute(
    'aria-expanded',
    'true'
  )
})
