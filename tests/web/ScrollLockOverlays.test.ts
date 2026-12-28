import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
import type { Surface } from './ScrollLockOverlays'

declare const overlays: typeof import('./ScrollLockOverlays')
const load = browserCase('./ScrollLockOverlays.tsx', 'overlays')

for (const surface of [
  'tooltip',
  'responsive',
  'adapted',
  'select',
] satisfies Surface[]) {
  test(surface + ' honors scroll locking and opt-out', async ({ page }) => {
    await load(page)
    const update = async (enabled: boolean, alwaysDisabled = false) => {
      await page.evaluate(
        ({ surface, enabled, alwaysDisabled }) =>
          overlays.render(surface, enabled, alwaysDisabled),
        { surface, enabled, alwaysDisabled }
      )
      await page.evaluate(
        () =>
          new Promise<void>((done) => {
            requestAnimationFrame(() => requestAnimationFrame(() => done()))
          })
      )
      return page.evaluate(
        () => getComputedStyle(document.documentElement).overflow === 'hidden'
      )
    }
    const locked = await update(true)
    if (surface === 'adapted' || surface === 'select') {
      await expect(page.locator('#adapted-panel')).toBeAttached()
    } else {
      await expect(
        page.getByText(surface === 'tooltip' ? 'Help' : 'Apply')
      ).toBeAttached()
    }
    const unlocked = await update(false)
    expect([locked, unlocked]).toEqual([true, false])
    if (surface === 'responsive') expect(await update(true, true)).toBe(false)
  })
}
