import { expect, test, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const popup: typeof import('./PopupGeometryBrowser')
const load = browserCase('./PopupGeometryBrowser.tsx', 'popup')

test.use({ viewport: { width: 400, height: 300 } })
test.beforeEach(async ({ page }) => {
  await load(page)
})

async function bounds(page: Page) {
  return page.locator('#popup').evaluate((el) => el.getBoundingClientRect().toJSON())
}

test('an edge popper clears its trigger and remains on screen', async ({ page }) => {
  await page.evaluate(() => popup.mount())
  const trigger = await page.getByText('Options').boundingBox()
  await expect
    .poll(async () => (await bounds(page)).top)
    .toBeGreaterThanOrEqual(trigger!.y + trigger!.height)
  expect((await bounds(page)).left).toBeGreaterThanOrEqual(0)
})

test('a popper honors an explicit collision opt-out', async ({ page }) => {
  await page.evaluate(() => popup.mount({ stayInFrame: false, allowFlip: false }))
  await expect.poll(async () => (await bounds(page)).top).toBeLessThan(0)
})

test('unmeasured popper actions are absent from focus and accessibility', async ({
  page,
}) => {
  await page.evaluate(() => popup.mount({ anchored: false }))
  await page.locator('#action').focus()
  await expect(page.locator('#action')).not.toBeFocused()
  await expect(page.getByRole('button', { name: 'Details' })).toHaveCount(0)
})

test('resize preserves tighter authored limits', async ({ page }) => {
  await page.evaluate(() =>
    popup.mount({ capped: true, placement: 'bottom', resize: true, stayInFrame: true })
  )
  await expect(page.locator('#popup').locator('..')).toHaveCSS('opacity', '1')
  expect(await bounds(page)).toMatchObject({ width: 120, height: 65 })
})

test('resize and shift share the default inset for object options', async ({ page }) => {
  await page.setViewportSize({ width: 200, height: 140 })
  await page.evaluate(() =>
    popup.mount({ placement: 'bottom', resize: true, stayInFrame: { mainAxis: true } })
  )
  await expect(page.locator('#popup').locator('..')).toHaveCSS('opacity', '1')
  const box = await bounds(page)
  expect(box.width).toBeLessThanOrEqual(180)
  expect(box.height).toBeLessThanOrEqual(120)
})

for (const kind of ['popover', 'tooltip'] as const) {
  test(`a long ${kind} wraps inside the viewport inset unless resizing is disabled`, async ({
    page,
  }) => {
    await page.evaluate((kind) => popup.longPanel(kind), kind)
    const panel = page.getByRole(kind === 'popover' ? 'dialog' : 'tooltip')
    await expect(panel).toHaveCSS('opacity', '1')
    const box = (await panel.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(10)
    expect(box.x + box.width).toBeLessThanOrEqual(390)
    await page.evaluate((kind) => popup.longPanel(kind, { resize: false }), kind)
    await expect.poll(async () => (await panel.boundingBox())!.width).toBeGreaterThan(380)
  })
}

for (const embedded of [true, false]) {
  test(`follows the ${embedded ? 'iframe window' : 'visual viewport'} resize event`, async ({
    page,
  }) => {
    await page.evaluate((embed) => popup.viewport(embed), embedded)
    const panel = (embedded ? page.frameLocator('iframe') : page).locator('#popup')
    const left = async () => {
      await page.evaluate(() => popup.syncStyles())
      return Math.round((await panel.boundingBox())!.x)
    }
    await expect
      .poll(async () => {
        await left()
        return (await panel.boundingBox())?.width
      })
      .toBe(100)
    const start = embedded ? 60 : 50
    await expect.poll(left).toBe(start)
    await page.evaluate((embed) => popup.move(embed), embedded)
    await expect.poll(left).toBe(start + 32)
  })
}
