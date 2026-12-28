import { expect, test, type Page } from '@playwright/test'
import { tabStopKey } from '../a11y/keys'
import { browserCase } from './mountBrowserCase'

declare const hints: typeof import('./HintsBrowser')
const load = browserCase('./HintsBrowser.tsx', 'hints')
test.use({ viewport: { width: 480, height: 340 } })
async function open(page: Page, mode: string) {
  await load(page)
  await page.evaluate((mode) => hints.show(mode), mode)
  return page.locator('#target')
}
test('a conditional empty child leaves surrounding content mounted', async ({ page }) => {
  await open(page, 'empty')
  await expect(page.locator('#last')).toHaveText('Next')
})
test('a simple hint preserves both refs and the visible name', async ({ page }) => {
  await open(page, 'simple')
  await expect(page.getByRole('button', { name: 'Help', exact: true })).toHaveId('target')
  expect(
    await page.evaluate(
      () => !!hints.inner.current && hints.inner.current === hints.outer.current
    )
  ).toBe(true)
})
test('start alignment follows the document direction', async ({ page }) => {
  const target = await open(page, 'rtl')
  const right = await target.evaluate((e) => e.getBoundingClientRect().right)
  await expect
    .poll(() =>
      page
        .getByRole('tooltip')
        .evaluate((e, edge) => Math.abs(e.getBoundingClientRect().right - edge), right)
    )
    .toBeLessThan(2)
})
test('long help text fits inside a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 226, height: 340 })
  await open(page, 'narrow')
  const text = page.getByRole('tooltip').getByText('Information about available')
  // The text leaves room for padding and the inset on both sides.
  await expect
    .poll(() => text.evaluate((el) => el.getBoundingClientRect().width))
    .toBeLessThanOrEqual(226 - 64)
  await expect
    .poll(() =>
      page.getByRole('tooltip').evaluate((e) => {
        const { left, right } = e.getBoundingClientRect()
        return left >= 0 && right <= 226
      })
    )
    .toBe(true)
})
test('a nested tooltip owns its portal level', async ({ page }) => {
  await open(page, 'layer')
  expect(
    await page.locator('#details').evaluate((e) => {
      for (let node: Element | null = e; node; node = node.parentElement)
        if (getComputedStyle(node).zIndex === '812345') return false
      return true
    })
  ).toBe(true)
})
test('an independent dismiss option leaves keyboard focus outside the hint', async ({
  page,
}) => {
  await open(page, 'focus')
  await expect(page.getByRole('tooltip')).toBeVisible()
  await page.locator('#editor').focus()
  await expect(page.locator('#editor')).toBeFocused()
  expect(await page.evaluate(() => hints.focusEvents)).toEqual([])
})
for (const mode of ['scroll', 'manual'])
  test('dismiss open hints via ' + mode, async ({ page }) => {
    await (await open(page, mode)).hover()
    await expect(page.getByRole('tooltip')).toBeVisible()
    if (mode === 'manual') await page.evaluate(() => hints.closeOpenTooltips())
    else await page.locator('#scroller').evaluate((e) => (e.scrollTop = 70))
    await expect(page.getByRole('tooltip')).toHaveCount(0)
  })
test('a small scroll dismisses the hint while the pointer remains over its trigger', async ({
  page,
}) => {
  const target = await open(page, 'scroll')
  await target.hover()
  await expect(page.getByRole('tooltip')).toBeVisible()
  const point = await target.evaluate((el) => {
    const box = el.getBoundingClientRect()
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  })
  await page.locator('#scroller').evaluate((el) => (el.scrollTop = 7))
  await expect.poll(() => page.evaluate(() => hints.changes.includes(false))).toBe(true)
  // WebKit hit-tests the stationary pointer again on the next paint.
  await page.evaluate(
    () =>
      new Promise((done) => {
        requestAnimationFrame(() => requestAnimationFrame(done))
      })
  )
  expect(
    await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id, point)
  ).toBe('target')
  expect(await page.evaluate(() => hints.changes)).toEqual([true, false])
  await expect(page.getByRole('tooltip')).toHaveCount(0)
  await page.mouse.move(3, 3)
  await target.hover()
  await expect(page.getByRole('tooltip')).toBeVisible()
})

test('pending hover checks if the trigger is still enabled', async ({ page }) => {
  const target = await open(page, 'disable')
  await target.hover()
  await target.evaluate((e) => ((e as HTMLButtonElement).disabled = true))
  await page.waitForTimeout(260)
  expect(await page.evaluate(() => hints.changes)).toEqual([])
})
test('a shorter open delay cannot bypass the dwell interval', async ({ page }) => {
  await (await open(page, 'dwell')).hover()
  await page.waitForTimeout(125)
  expect(await page.evaluate(() => hints.changes)).toEqual([])
  await expect(page.getByRole('tooltip')).toBeVisible()
})
test('keyboard help remains available across pointer exit', async ({ page }) => {
  const target = await open(page, 'retained')
  await page.locator('#editor').focus()
  const tab = tabStopKey(page, 'Tab')
  await page.keyboard.press(tab)
  // Firefox also puts the scroll container itself in the keyboard order.
  if (await page.locator('#scroller').evaluate((el) => el === document.activeElement)) {
    await page.keyboard.press(tab)
  }
  await expect(target).toBeFocused()
  await expect(page.getByRole('tooltip')).toBeVisible()
  await target.hover()
  await page.mouse.move(3, 3, { steps: 5 })
  await page.waitForTimeout(420)
  await expect(page.getByRole('tooltip')).toBeVisible()
})
test('the active member retains its own close delay', async ({ page }) => {
  await (await open(page, 'warm')).hover()
  await expect(page.getByRole('tooltip')).toBeVisible()
  await page.mouse.move(3, 3, { steps: 4 })
  await page.waitForTimeout(205)
  await expect(page.getByRole('tooltip')).toBeVisible()
  await expect(page.getByRole('tooltip')).toHaveCount(0)
})

test.describe('touch input', () => {
  test.use({ hasTouch: true })
  for (const mode of ['touch', 'unscoped'])
    test('a tap does not synthesize help on a ' + mode + ' trigger', async ({ page }) => {
      const target = await open(page, mode)
      await target.tap()
      await page.waitForTimeout(350)
      expect(await page.evaluate(() => hints.changes)).toEqual([])
      await expect(page.getByRole('tooltip')).toHaveCount(0)
    })
})
