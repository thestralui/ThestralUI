import { expect, test, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
import type { Settings } from './ScrollViewBrowser'

declare const view: typeof import('./ScrollViewBrowser')

const load = browserCase('./ScrollViewBrowser.tsx', 'view')

async function mount(page: Page, settings: Settings = {}) {
  await load(page)
  await page.evaluate(async (settings) => {
    view.render(settings)
    await view.nextLayout()
  }, settings)
}

test('single-axis indicator suppression leaves the other scrollbar available', async ({
  page,
}) => {
  await mount(page)
  const state = () =>
    page.evaluate(() => {
      const scrollport = view.node()
      // Some browser profiles hide scrollbars by default. Check the actual
      // author rules too, so a hidden platform scrollbar cannot mask a bug.
      // Runtime rules can be inserted directly into a cascade layer.
      function hasScrollbarRule(rules: CSSRuleList): boolean {
        return Array.from(rules).some((rule) => {
          if (
            typeof CSSLayerBlockRule !== 'undefined' &&
            rule instanceof CSSLayerBlockRule
          )
            return hasScrollbarRule(rule.cssRules)
          return (
            rule instanceof CSSStyleRule &&
            rule.style.scrollbarWidth === 'none' &&
            scrollport.matches(rule.selectorText)
          )
        })
      }
      const hidesBothAxes = Array.from(document.styleSheets).some((sheet) =>
        hasScrollbarRule(sheet.cssRules)
      )
      return { width: getComputedStyle(scrollport).scrollbarWidth, hidesBothAxes }
    })
  const normal = await state()
  expect(normal.hidesBothAxes).toBe(false)
  await page.evaluate(() => view.render({ horizontalIndicator: false }))
  expect(await state()).toEqual(normal)
  await page.evaluate(() => view.render({ verticalIndicator: false }))
  expect(await state()).toEqual(normal)
  await page.evaluate(() =>
    view.render({ verticalIndicator: false, horizontalIndicator: false })
  )
  expect(await state()).toEqual({ width: 'none', hidesBothAxes: true })
})

test('the DOM scrollTo overloads survive ref decoration', async ({ page }) => {
  await mount(page)
  expect(
    await page.evaluate(() => {
      const el = view.node()
      el.scrollTo({ top: 90, left: 0 })
      const byOptions = el.scrollTop
      el.scrollTo(0, 160)
      const byCoordinates = el.scrollTop
      el.scrollTo({ y: 50, animated: false })
      return [byOptions, byCoordinates, el.scrollTop]
    })
  ).toEqual([90, 160, 50])
})

test('disabling the focused scrollport keeps focus in place', async ({ page }) => {
  await mount(page)
  await page.locator('#scroll').focus()
  expect(
    await page.evaluate(async () => {
      view.render({ enabled: false })
      await view.nextLayout()
      return [document.activeElement === view.node(), view.node().tabIndex]
    })
  ).toEqual([true, -1])
})

test('only overflowing scrollports join the tab sequence', async ({ page }) => {
  await mount(page, { rows: 1 })
  expect(await page.evaluate(() => view.node().tabIndex)).toBe(-1)
  await page.evaluate(() => view.render())
  await expect(page.locator('#scroll')).toHaveJSProperty('tabIndex', 0)
})

test('RTL methods and events use positive logical offsets', async ({ page }) => {
  await mount(page, { rtl: true })
  expect(
    await page.evaluate(async () => {
      const el = view.node()
      el.scrollTo({ x: 80, animated: false })
      const physical = el.scrollLeft
      el.scrollLeft = -80
      await view.nextLayout()
      return [physical, view.events[0]?.nativeEvent.contentOffset.x]
    })
  ).toEqual([-80, 80])
})

test('scrolling does not report unchanged content dimensions', async ({ page }) => {
  await mount(page)
  await expect.poll(() => page.evaluate(() => view.sizes.length)).toBeGreaterThan(0)
  const sizes = await page.evaluate(async () => {
    const el = view.node()
    el.scrollTop = 80
    await view.nextLayout()
    el.scrollTop = 160
    await view.nextLayout()
    await new Promise((resolve) => {
      setTimeout(resolve, 250)
    })
    return view.sizes
  })
  expect(sizes).toHaveLength(1)
  await page.evaluate(() => view.render({ rows: 18 }))
  await expect.poll(() => page.evaluate(() => view.sizes.length)).toBe(2)
})

test('the refresh indicator keeps its own content inside one scrollport', async ({
  page,
}) => {
  await mount(page, { refresh: true })
  expect(
    await page.evaluate(() => {
      const indicator = document.getElementById('refresh')!
      return [
        view.node().contains(indicator),
        indicator.textContent,
        getComputedStyle(indicator).overflowY,
      ]
    })
  ).toEqual([true, 'Refreshing', 'visible'])
})

test('disabled scrollports allow page panning and zooming', async ({ page }) => {
  await mount(page, { enabled: false })
  expect(await page.evaluate(() => getComputedStyle(view.node()).touchAction)).toBe(
    'auto'
  )
})

test('reduced motion applies to scrollTo and scrollToEnd', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await mount(page)
  expect(
    await page.evaluate(() => {
      const el = view.node()
      el.scrollTo({ y: 80, animated: true })
      const first = el.scrollTop
      el.scrollToEnd({ animated: true })
      return [first, el.scrollTop === el.scrollHeight - el.clientHeight]
    })
  ).toEqual([80, true])
})

test('scroll events retain a snapshot of offsets and the inner viewport', async ({
  page,
}) => {
  await mount(page, { border: true })
  expect(
    await page.evaluate(async () => {
      const el = view.node()
      el.scrollTop = 60
      await view.nextLayout()
      const event = view.events[0]
      if (!event.persist) throw new Error('Missing persist on a dispatched scroll event')
      event.persist()
      el.scrollTop = 130
      return [
        event.nativeEvent.contentOffset.y,
        event.nativeEvent.layoutMeasurement.width === el.clientWidth,
        event.nativeEvent.layoutMeasurement.height === el.clientHeight,
        'persist' in event && typeof event.persist === 'function',
      ]
    })
  ).toEqual([60, true, true, true])
})

test('paging snaps to the viewport regardless of row height', async ({ page }) => {
  await mount(page, { paging: true })
  await page.evaluate(() => view.node().scroll({ top: 80, behavior: 'instant' }))
  await expect.poll(() => page.evaluate(() => view.node().scrollTop)).toBe(100)
  expect(
    await page.evaluate(
      () =>
        document.getElementById('row-0')!.parentElement === view.node().getInnerViewNode()
    )
  ).toBe(true)
})

for (const rtl of [false, true]) {
  test(`a shorter ${rtl ? 'horizontal RTL' : 'vertical'} list releases obsolete pages`, async ({
    page,
  }) => {
    await mount(page, { paging: true, rtl })
    const scroll = page.locator('#scroll')
    await expect(scroll).toHaveJSProperty('tabIndex', 0)
    await page.evaluate((rtl) => view.render({ rows: 1, paging: true, rtl }), rtl)
    await expect(scroll).toHaveJSProperty('tabIndex', -1)
    expect(
      await scroll.evaluate((node) => [
        node.scrollWidth - node.clientWidth,
        node.scrollHeight - node.clientHeight,
      ])
    ).toEqual([0, 0])
  })
}

test('sticky header indices count rendered rows only', async ({ page }) => {
  await mount(page, { sticky: true })
  expect(
    await page.evaluate(async () => {
      const el = view.node()
      el.scrollTop = 100
      await view.nextLayout()
      return (
        document.getElementById('row-0')!.getBoundingClientRect().top -
        el.getBoundingClientRect().top
      )
    })
  ).toBe(0)
})
