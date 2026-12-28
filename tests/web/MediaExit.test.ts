import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const mediaExit: typeof import('./MediaExitBrowser')
const load = browserCase('./MediaExitBrowser.tsx', 'mediaExit')

test('changing the exit property set keeps the running opacity transition', async ({
  page,
}) => {
  await page.setViewportSize({ width: 990, height: 524 })
  await load(page)
  await page.evaluate(() => mediaExit.render(true))
  const panel = page.locator('#panel')
  await expect(panel).toHaveAttribute('data-compact', 'false')
  await page.evaluate(() => mediaExit.render(false))
  const before = await page.waitForFunction(() => {
    const node = document.querySelector('#panel')
    if (!node) return
    const opacity = Number(getComputedStyle(node).opacity)
    if (opacity > 0 && opacity < 0.68) return opacity
  })
  await page.setViewportSize({ width: 640, height: 524 })
  await expect(panel).toHaveAttribute('data-compact', 'true')
  const after = await panel.evaluate((node) => Number(getComputedStyle(node).opacity))
  expect(after).toBeLessThanOrEqual(Number(await before.jsonValue()))
  await expect(panel).toHaveCount(0)
  expect(await page.evaluate(() => mediaExit.phases)).toEqual(['start', 'end', 'removed'])
})

test('the exit transition is active before the next animation frame', async ({
  page,
}) => {
  await load(page)
  await page.evaluate(() => mediaExit.render(true))
  await expect(page.locator('#panel')).toBeVisible()

  const timing = await page.evaluate(async () => {
    const panel = document.querySelector('#panel')!
    mediaExit.render(false)
    await Promise.resolve()
    const opacity = panel
      .getAnimations()
      .find(
        (animation) =>
          animation instanceof CSSTransition &&
          ['opacity', '--thestralui-exit-opacity'].includes(animation.transitionProperty)
      )
    return {
      duration: opacity?.effect?.getTiming().duration,
      // Chromium can round the document timestamp differently when reading
      // startTime back. A running transition at local time zero started this frame.
      started:
        typeof opacity?.startTime === 'number' &&
        opacity.timeline === document.timeline &&
        opacity.playState === 'running' &&
        !opacity.pending &&
        opacity.playbackRate === 1 &&
        opacity.currentTime === 0,
    }
  })
  expect(timing).toEqual({ duration: 1400, started: true })
  await expect(page.locator('#panel')).toHaveCount(0)
  expect(await page.evaluate(() => mediaExit.phases)).toEqual(['start', 'end', 'removed'])
})
