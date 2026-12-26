import { expect, test, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
import type { Surface } from './DialogOwnership'

declare const dialogs: typeof import('./DialogOwnership')
const load = browserCase('./DialogOwnership.tsx', 'dialogs')

async function render(page: Page, surface: Surface, open = true, cancelable = true) {
  await page.evaluate(
    ({ surface, open, cancelable }) => dialogs.render(surface, open, cancelable),
    { surface, open, cancelable }
  )
  if (open) await expect(page.locator('#action')).toBeAttached()
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      })
  )
}

test.beforeEach(async ({ page }) => {
  await load(page)
})

for (const surface of ['dialog', 'controlled'] as const) {
  test(
    surface + ' returns to the field active at programmatic open',
    async ({ page }) => {
      await render(page, surface, false)
      await page.locator('#editor').focus()
      await render(page, surface)
      await page.locator('#action').focus()
      await render(page, surface, false)
      await expect(page.locator('#editor')).toBeFocused()
    }
  )
}

test('modal isolation keeps live announcements available and controls inert', async ({
  page,
}) => {
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<section><div id="status" role="status">Saved</div><button id="behind" type="button">Behind</button></section>'
    )
  })
  await render(page, 'dialog')
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div id="toast" aria-live="polite">Connected</div>'
    )
  })
  expect(
    await page.evaluate(() =>
      ['status', 'toast', 'behind'].map(
        (id) => !!document.getElementById(id)?.closest('[inert]')
      )
    )
  ).toEqual([false, false, true])
})

for (const surface of ['dialog', 'sheet'] as const) {
  test(surface + ' ignores Escape while an IME is composing', async ({ page }) => {
    await render(page, surface)
    await page.evaluate(() => {
      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
          isComposing: true,
          cancelable: true,
        })
      )
    })
    expect(await page.evaluate(() => dialogs.events)).toEqual([])
    await page.keyboard.press('Escape')
    await expect.poll(() => page.evaluate(() => dialogs.events)).toEqual(['dismiss'])
  })
}

test('an action-only alert focuses its confirmation button', async ({ page }) => {
  await render(page, 'alert')
  await expect(page.locator('#action')).toBeFocused()
})

for (const surface of ['dialog', 'alert'] as const) {
  test(
    surface + ' honors cancelable=false and allows explicit close',
    async ({ page }) => {
      await render(page, surface, true, false)
      await page.keyboard.press('Escape')
      await page.evaluate(() => {
        document.body.dispatchEvent(
          new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' })
        )
      })
      expect(await page.evaluate(() => dialogs.events)).toEqual([])
      await page.locator('#action').click()
      await expect.poll(() => page.evaluate(() => dialogs.events)).toEqual(['dismiss'])
    }
  )
}

test('a portal inside an external modal keeps focus and owns one Escape', async ({
  page,
}) => {
  await render(page, 'external', false)
  await expect(page.locator('#external')).toBeAttached()
  await page.locator('#external').focus()
  await render(page, 'external')
  await page.locator('#action').focus()
  const inside = await page
    .locator('#action')
    .evaluate((node) => node === document.activeElement)
  await page.keyboard.press('Escape')
  expect([inside, await page.evaluate(() => dialogs.events)]).toEqual([true, ['layer']])
})
