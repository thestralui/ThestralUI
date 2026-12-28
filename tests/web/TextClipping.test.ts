import { expect, test } from '@playwright/test'
import { tabStopKey } from '../a11y/keys'
import { browserCase } from './mountBrowserCase'

declare const clips: typeof import('./TextClipping')
const load = browserCase('./TextClipping.tsx', 'clips')

test.beforeEach(async ({ page }) => {
  await load(page)
  await page.evaluate(() => clips.mount())
})

test('single-line ellipsis has a clipping box in inline text flow', async ({ page }) => {
  for (const id of ['ellipsis', 'single']) {
    const text = page.locator('#' + id)
    await expect(text).toHaveCSS('text-overflow', 'ellipsis')
    expect(
      await text.evaluate((node) => [
        node.clientWidth,
        node.clientHeight,
        node.scrollWidth > node.clientWidth,
      ])
    ).toEqual([156, 22, true])
  }
})

test('explicit line count wins in either prop order', async ({ page }) => {
  for (const id of ['both', 'reversed']) {
    const text = page.locator('#' + id)
    await expect(text).toHaveCSS('white-space', 'normal')
    expect(await text.evaluate((node) => node.clientHeight)).toBe(44)
  }
})

test('clipped links leave the tab order until resizing exposes them', async ({
  page,
  browserName,
}) => {
  const first = page.locator('#visible')
  const clipped = page.locator('#clipped')
  await page.locator('#before').focus()
  await page.keyboard.press(tabStopKey(page, 'Tab'))
  await expect(first).toBeFocused()
  // WebKit paints a trailing anchor beside the ellipsis. It remains usable
  // until following text moves it outside the visible lines.
  const trailingLinkIsVisible = await clipped.evaluate((link) => {
    const rect = link.getBoundingClientRect()
    return (
      document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) ===
      link
    )
  })
  expect(trailingLinkIsVisible).toBe(browserName === 'webkit')
  if (browserName === 'webkit') {
    await page.keyboard.press(tabStopKey(page, 'Tab'))
    await expect(clipped).toBeFocused()
  }
  await page.keyboard.press(tabStopKey(page, 'Tab'))
  await expect(page.locator('#after')).toBeFocused()

  await page.locator('#clamp').evaluate((node) => {
    node.append(' The complete agreement is available here.')
  })
  await expect(clipped).toHaveAttribute('inert', '')
  await first.focus()
  await page.keyboard.press(tabStopKey(page, 'Tab'))
  await expect(page.locator('#after')).toBeFocused()
  await page.locator('#clamp').evaluate((node) => {
    node.style.width = '960px'
  })
  await expect(clipped).not.toHaveAttribute('inert', '')
  await first.focus()
  await page.keyboard.press(tabStopKey(page, 'Tab'))
  await expect(clipped).toBeFocused()
})

test('a responsive one-line clamp wraps after the viewport narrows', async ({ page }) => {
  const text = page.locator('#responsive')
  await page.setViewportSize({ width: 1200, height: 600 })
  await expect(text).toHaveCSS('-webkit-line-clamp', '1')
  expect(await text.evaluate((node) => node.clientHeight)).toBe(22)
  await page.setViewportSize({ width: 340, height: 600 })
  await expect(text).toHaveCSS('-webkit-line-clamp', '3')
  await expect(text).toHaveCSS('white-space', 'normal')
  expect(await text.evaluate((node) => node.clientHeight)).toBe(66)
})

test('single-line clipping keeps an earlier explicit maximum width', async ({ page }) => {
  for (const id of ['limited-ellipsis', 'limited-single']) {
    await expect(page.locator('#' + id)).toHaveCSS('max-width', '83px')
  }
})
