import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const scrollLock: typeof import('./ScrollLockBrowser')
declare const otherLock: typeof import('./ScrollLockBrowser')

const load = browserCase('./ScrollLockBrowser.tsx', 'scrollLock')
const second = browserCase('./ScrollLockBrowser.tsx', 'otherLock')

test.use({ viewport: { width: 480, height: 400 } })

test.beforeEach(async ({ page }) => {
  await load(page)
  await page.evaluate(() => scrollLock.setup())
})

test('the viewport consumes overscroll while locked', async ({ page }) => {
  expect(
    await page.evaluate(() => {
      scrollLock.lock()
      return getComputedStyle(document.documentElement).overscrollBehavior
    })
  ).toBe('none')
})

test('an inner application scroller is locked while overlay content scrolls', async ({
  page,
}) => {
  await page.evaluate(() => scrollLock.lock())
  await page.mouse.move(50, 125)
  await page.mouse.wheel(0, 100)
  await page.mouse.move(220, 125)
  await page.mouse.wheel(0, 100)
  await expect
    .poll(() => page.locator('#panel').evaluate((node) => node.scrollTop))
    .toBeGreaterThan(0)
  expect(await page.locator('#background').evaluate((node) => node.scrollTop)).toBe(0)
  await page.evaluate(() => scrollLock.lock(false))
  await page.mouse.move(50, 125)
  await page.mouse.wheel(0, 100)
  await expect
    .poll(() => page.locator('#background').evaluate((node) => node.scrollTop))
    .toBeGreaterThan(0)
})

test('a lock in a portal targets the receiving frame', async ({ page }) => {
  expect(
    await page.evaluate(() => {
      const frame = document.body.appendChild(document.createElement('iframe'))
      scrollLock.lock(true, true)
      return [
        frame.contentDocument!.documentElement.style.overflow,
        document.documentElement.style.overflow,
      ]
    })
  ).toEqual(['hidden', ''])
})

test('multiple package copies release only their own locks', async ({ page }) => {
  await second(page)
  expect(
    await page.evaluate(() => {
      const html = document.documentElement
      scrollLock.lock()
      otherLock.lock()
      scrollLock.lock(false)
      const remaining = html.style.overflow
      otherLock.lock(false)
      return [remaining, html.style.overflow]
    })
  ).toEqual(['hidden', ''])
})

test('unlock restores both horizontal and vertical position', async ({ page }) => {
  expect(
    await page.evaluate(() => {
      document.body.style.width = '1400px'
      window.scrollTo(150, 240)
      scrollLock.lock()
      scrollLock.lock(false)
      return [window.scrollX, window.scrollY]
    })
  ).toEqual([150, 240])
})

test('unlock keeps a newly focused editor in view', async ({ page }) => {
  expect(
    await page.evaluate(() => {
      window.scrollTo(0, 150)
      scrollLock.lock()
      const editor = document.getElementById('editor')!
      editor.focus()
      scrollLock.lock(false)
      const rect = editor.getBoundingClientRect()
      return (
        document.activeElement === editor &&
        rect.bottom <= window.innerHeight &&
        rect.top >= 0
      )
    })
  ).toBe(true)
})

test.describe('iOS web scroll lock', () => {
  test.use({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18 Mobile/15E148 Safari/604.1',
  })
  test('a fixed body retains its previous content width', async ({ page }) => {
    const [before, after] = await page.evaluate(() => {
      const before = document.body.getBoundingClientRect().width
      scrollLock.lock()
      return [before, document.body.getBoundingClientRect().width]
    })
    expect(after).toBe(before)
  })
  test('sticky navigation remains at the viewport edge', async ({ page }) => {
    const [before, after] = await page.evaluate(() => {
      window.scrollTo(0, 300)
      const header = document.querySelector('header')!
      const before = header.getBoundingClientRect().top
      scrollLock.lock()
      return [before, header.getBoundingClientRect().top]
    })
    expect(after).toBe(before)
  })
  test('restores immediately even on a smooth-scrolling document', async ({ page }) => {
    expect(
      await page.evaluate(() => {
        window.scrollTo(0, 300)
        document.documentElement.style.scrollBehavior = 'smooth'
        scrollLock.lock()
        document.body.getBoundingClientRect()
        scrollLock.lock(false)
        return [window.scrollY, document.documentElement.style.scrollBehavior]
      })
    ).toEqual([300, 'smooth'])
  })
})

test.describe('embedded iOS web views', () => {
  test.use({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
  })
  test('locks the page and retains the visible anchor on rotation', async ({ page }) => {
    await page.evaluate(() => {
      document
        .querySelector('header')!
        .insertAdjacentHTML(
          'afterend',
          '<div style="height:50vw"></div><p id="anchor">Current paragraph</p>'
        )
      window.scrollTo(0, 240)
    })
    const anchor = page.locator('#anchor')
    const top = await anchor.evaluate((node) => node.getBoundingClientRect().top)
    await page.evaluate(() => scrollLock.lock())
    expect(await page.evaluate(() => document.body.style.position)).toBe('fixed')
    await page.setViewportSize({ width: 650, height: 360 })
    await page.evaluate(() => scrollLock.lock(false))
    expect(await anchor.evaluate((node) => node.getBoundingClientRect().top)).toBe(top)
  })
})
