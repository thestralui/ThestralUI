import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const portals: typeof import('./PortalOwnership')
const load = browserCase('./PortalOwnership.tsx', 'portals')

test.beforeEach(async ({ page }) => {
  await load(page)
})

test('the portal host allows touch zoom', async ({ page }) => {
  await page.evaluate(() => portals.render('portal'))
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(portals.host()).touchAction))
    .toBe('auto')
})
test('a portal created from an iframe belongs to the frame', async ({ page }) => {
  await page.evaluate(() => portals.render('frame'))
  await expect(page.frameLocator('iframe').locator('#action')).toBeAttached()
  await expect(page.locator('#action')).toHaveCount(0)
})
test('a portal opened inside a modal dialog stays in the top layer', async ({ page }) => {
  await page.evaluate(() => portals.render('dialog'))
  await expect(page.locator('dialog #action')).toBeAttached()
})
test('bottom-anchored content follows the visible viewport', async ({ page }) => {
  await page.evaluate(() => {
    portals.render('portal')
    const viewport = window.visualViewport!
    Object.defineProperties(viewport, {
      height: { value: 260 },
      width: { value: 320 },
      offsetLeft: { value: 15 },
      offsetTop: { value: 25 },
    })
    viewport.dispatchEvent(new Event('resize'))
  })
  await expect
    .poll(() =>
      page.evaluate(() => {
        const rect = document.getElementById('action')!.getBoundingClientRect()
        return [rect.left, rect.bottom]
      })
    )
    .toEqual([15, 285])
})
test('a host renders imperative and declarative items and honors their lifecycle', async ({
  page,
}) => {
  await page.evaluate(() => portals.render('items'))
  await expect(page.locator('#rendered #notice')).toHaveAttribute('data-host', 'toolbar')
  await expect(page.locator('#rendered #item')).toHaveAttribute('data-host', 'toolbar')
  await page.evaluate(() => portals.render('items', 'Next'))
  await expect(page.locator('#item')).toHaveText('Next')
  await page.evaluate(() => portals.render('items', ''))
  await expect(page.locator('#item')).toHaveCount(0)
  expect(await page.evaluate(() => portals.calls)).toEqual(['mount', 'update', 'unmount'])
})
test('a root item escapes clipped ancestors and retains the source theme update', async ({
  page,
}) => {
  await page.evaluate(() => portals.render('clipped'))
  await expect(page.locator('#panel')).toBeAttached()
  expect(
    await page.locator('#panel').evaluate((node) => {
      const rect = node.getBoundingClientRect()
      return [
        getComputedStyle(node).backgroundColor,
        document.elementFromPoint(rect.x + 5, rect.y + 5) === node,
      ]
    })
  ).toEqual(['rgb(12, 86, 142)', true])
})

test('a hidden accessibility subtree is excluded from the accessibility tree', async ({
  page,
}) => {
  await page.evaluate(() => portals.render('hidden'))
  await expect(page.locator('#action')).toBeAttached()
  await expect(page.getByRole('button', { name: 'Action' })).toHaveCount(0)
})
