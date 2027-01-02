import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'DrawerCase' })
})

test('Tab stays in the drawer and Escape dismisses only the top layer', async ({
  page,
}) => {
  const open = page.getByTestId('drawer-drawn-open')
  const panel = page.getByTestId('drawer-drawn-panel')
  const results = page.getByTestId('drawer-results')
  const offset = await results.evaluate((node) => {
    node.scrollTop = 96
    return node.scrollTop
  })
  expect(offset).toBeGreaterThan(0)
  await expect(open).toHaveAccessibleName(/Open .*Filters/)
  await open.press('Enter')
  await expect(panel).toBeVisible()
  await expect(page.getByTestId('drawer-drawn-close')).toHaveAccessibleName(
    /Close .*Filters/
  )
  await page.getByTestId('drawer-apply').focus()
  for (const key of ['Tab', 'Shift+Tab', 'Shift+Tab', 'Tab']) {
    await page.keyboard.press(key)
    await expect
      .poll(() => panel.evaluate((node) => node.contains(document.activeElement)))
      .toBe(true)
  }
  const help = page.getByTestId('drawer-help')
  await help.click()
  const tip = page.getByTestId('drawer-tip')
  await expect(tip).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(tip).toBeHidden()
  await expect(panel).toBeVisible()
  await expect(help).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(open).toBeFocused()
  expect(await results.evaluate((node) => node.scrollTop)).toBe(offset)
  await open.click()
  await page.getByTestId('drawer-query').fill('park')
  await page.getByTestId('drawer-apply').click()
  await expect(panel).toBeHidden()
  await expect(page.getByTestId('drawer-count')).toHaveText('Route stops (2)')
})

test('cancelling an edge drag restores the panel before a second drag closes it', async ({
  page,
}) => {
  await page.getByTestId('drawer-drawn-open').click()
  const panel = page.getByTestId('drawer-drawn-panel')
  await expect(panel).toBeVisible()
  const frame = await panel.boundingBox()
  if (!frame) throw Error('Missing panel bounds')
  const y = frame.y + frame.height * 0.8
  for (const cancel of [true, false]) {
    await page.mouse.move(frame.x + frame.width - 8, y)
    await page.mouse.down()
    await page.mouse.move(frame.x + frame.width * 0.3, y, { steps: 8 })
    if (cancel) await page.keyboard.press('Escape')
    await page.mouse.up()
    if (cancel) {
      await expect(panel).toBeVisible()
      await expect.poll(async () => (await panel.boundingBox())?.x).toBe(frame.x)
    }
  }
  await expect(panel).toBeHidden()
})

test('a drawer without an explicit direction follows the RTL page', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 700 })
  await page.addInitScript(() => {
    if (document.documentElement) {
      document.documentElement.dir = 'rtl'
      return
    }
    const observer = new MutationObserver(() => {
      if (!document.documentElement) return
      document.documentElement.dir = 'rtl'
      observer.disconnect()
    })
    observer.observe(document, { childList: true })
  })
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await page.getByTestId('drawer-drawn-open').click()
  const panel = page.getByTestId('drawer-drawn-panel')
  await expect(panel).toHaveCSS('direction', 'rtl')
  await expect
    .poll(() => panel.evaluate((node) => node.getBoundingClientRect().right))
    .toBeGreaterThan(598)
})

test('the system dialog follows both RTL edges and honors a refused dismissal', async ({
  page,
}) => {
  await page.setViewportSize({ width: 600, height: 700 })
  const open = page.getByTestId('drawer-system-open')
  const panel = page.getByTestId('drawer-system-panel')
  await expect(page.getByTestId('drawer-system-backdrop')).toBeHidden()
  await open.press('Enter')
  await expect(page.locator('dialog:modal')).toBeVisible()
  await expect(panel).toBeVisible()
  await expect
    .poll(() => panel.evaluate((node) => node.getBoundingClientRect().left))
    .toBeLessThan(2)
  await page.getByTestId('drawer-edit').click()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('drawer-warning')).toBeVisible()
  await expect(panel).toBeVisible()
  await page.getByTestId('drawer-discard').click()
  await expect(panel).toBeHidden()
  await expect(open).toBeFocused()
  await page.getByTestId('drawer-switch').click()
  await open.press('Enter')
  await expect(panel).toBeVisible()
  await expect
    .poll(() => panel.evaluate((node) => node.getBoundingClientRect().right))
    .toBeGreaterThan(598)
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(open).toBeFocused()
})

test('a magnified drawer keeps its close button within the viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 780, height: 1000 })
  await page.addStyleTag({ content: 'html { font-size: 200% } body { zoom: 2 }' })
  for (const look of ['drawn', 'system']) {
    await page.getByTestId(`drawer-${look}-open`).click()
    const panel = page.getByTestId(`drawer-${look}-panel`)
    const close = page.getByTestId(`drawer-${look}-close`)
    await expect(panel).toBeInViewport({ ratio: 0.99 })
    await expect(close).toBeInViewport({ ratio: 1 })
    await close.click()
    await expect(panel).toBeHidden()
  }
})

test('the panel leaves a reachable backdrop at narrow widths', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 })
  for (const mode of ['drawn', 'system']) {
    const prefix = 'drawer-' + mode
    await page.getByTestId(prefix + '-open').click()
    const panel = page.getByTestId(prefix + '-panel')
    await expect(panel).toBeVisible()
    const bounds = await panel.boundingBox()
    if (!bounds) throw Error('Missing panel bounds')
    expect(bounds.width).toBeLessThanOrEqual(272)
    await page.mouse.click(300, 250)
    await expect(panel).toBeHidden()
  }
})
