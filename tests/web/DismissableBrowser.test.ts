import { expect, test, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
import type { Settings } from './DismissableBrowser'

declare const layers: typeof import('./DismissableBrowser')
const load = browserCase('./DismissableBrowser.tsx', 'layers')

async function render(page: Page, settings: Settings = {}) {
  await page.evaluate((settings) => layers.render(settings), settings)
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        requestAnimationFrame(() => done())
      })
  )
}

test.beforeEach(async ({ page }) => {
  await load(page)
})

test('the Escape callback receives a native keyboard event', async ({ page }) => {
  await render(page)
  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => layers.events)).toEqual([
    'dom-escape',
    'lower-escape-key',
  ])
})

test('a touch canceled by scrolling cannot dismiss on the next inside click', async ({
  page,
}) => {
  await render(page)
  expect(
    await page.evaluate(() => {
      const touch = { bubbles: true, pointerType: 'touch' }
      layers.outside.dispatchEvent(new PointerEvent('pointerdown', touch))
      layers.outside.dispatchEvent(new PointerEvent('pointercancel', touch))
      const inside = document.getElementById('lower')!
      inside.dispatchEvent(new PointerEvent('pointerdown', touch))
      inside.click()
      return layers.events
    })
  ).toEqual([])
})

test('a modal makes lower layers unhittable even with explicit pointer events', async ({
  page,
}) => {
  await render(page, { other: true, modal: true })
  expect(
    await page.evaluate(() => {
      const lower = document.getElementById('lower')!
      const upper = document.getElementById('upper')!
      const hit = (node: HTMLElement) => {
        const rect = node.getBoundingClientRect()
        return document.elementFromPoint(rect.x + 5, rect.y + 5) === node
      }
      return [hit(lower), hit(upper)]
    })
  ).toEqual([false, true])
})

test('a modal isolates layers mounted in the same commit before the first paint', async ({
  page,
}) => {
  expect(
    await page.evaluate(() => {
      layers.render({ other: true, modal: true })
      return [
        !!document.getElementById('lower')!.closest('[inert]'),
        getComputedStyle(document.getElementById('upper')!).pointerEvents,
      ]
    })
  ).toEqual([true, 'auto'])
})

test('toggling a modal updates lower layer isolation before the next command', async ({
  page,
}) => {
  await render(page, { other: true, modal: true })
  expect(
    await page.evaluate(() =>
      [false, true, false].map((modal) => {
        layers.render({ other: true, modal })
        return !!document.getElementById('lower')!.closest('[inert]')
      })
    )
  ).toEqual([false, true, false])
})

test('closed layers ignore outside presses and focus', async ({ page }) => {
  await render(page, { closed: true })
  await page.locator('#outside').click()
  await page.locator('#outside').focus()
  expect(await page.evaluate(() => layers.events)).toEqual([])
})

test('one outside press dismisses only the top layer', async ({ page }) => {
  await render(page)
  await render(page, { other: true })
  await page
    .locator('#outside')
    .dispatchEvent('pointerdown', { pointerType: 'mouse', bubbles: true })
  expect(await page.evaluate(() => layers.events)).toEqual(['upper-outside-press'])
})

test('scoped branches coexist with global branches', async ({ page }) => {
  await render(page, { scopedBranch: true })
  await page.locator('#branch').click()
  await page.locator('#branch').focus()
  expect(await page.evaluate(() => layers.events)).toEqual([])
})

test('swapping the slotted host preserves the original opening order', async ({
  page,
}) => {
  await render(page, { other: true })
  await render(page, { other: true, swapped: true })
  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => layers.events)).toEqual(['upper-escape-key'])
})

test('Escape dismisses the newer Sheet above a layer', async ({ page }) => {
  await render(page)
  await render(page, { sheet: true })
  await page.keyboard.press('Escape')
  await expect.poll(() => page.evaluate(() => layers.events)).toEqual(['sheet-escape'])
})

test('a simultaneously mounted nested layer receives Escape first', async ({ page }) => {
  await render(page, { nested: true })
  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => layers.events)).toEqual(['upper-escape-key'])
})

test('iframe layers lock and listen to their own document', async ({ page }) => {
  await render(page, { iframe: true, modal: true })
  expect(
    await page.evaluate(() => {
      const doc = document.querySelector('iframe')!.contentDocument!
      doc.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      )
      doc
        .querySelector('#frame-outside')!
        .dispatchEvent(
          new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' })
        )
      return [
        document.body.style.pointerEvents,
        doc.body.style.pointerEvents,
        layers.events,
      ]
    })
  ).toEqual([
    '',
    'none',
    ['dom-escape', 'lower-escape-key', 'interact-outside-press', 'lower-outside-press'],
  ])
})

test('Escape also implements the declared React event contract', async ({ page }) => {
  await render(page, { inspectEscape: true })
  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => layers.events)).toEqual([
    'native',
    'function',
    'function',
    'function',
    'dom-escape',
    'lower-escape-key',
  ])
})
