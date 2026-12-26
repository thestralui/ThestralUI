import { test, expect, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
import type { Settings } from './ToastBrowser'

declare const noticesUI: typeof import('./ToastBrowser')
const load = browserCase('./ToastBrowser.tsx', 'noticesUI')
async function mount(page: Page, options: Settings = {}) {
  await load(page)
  await page.evaluate((options) => noticesUI.render(options), options)
}
async function one(page: Page, options: Settings = {}) {
  await mount(page, options)
  await page.evaluate(() => noticesUI.publish())
  await expect(page.locator('#item-one')).toBeAttached()
}

test('a browser notification keeps per-item options', async ({ page }) => {
  await mount(page, { native: true })
  await page.evaluate(() =>
    noticesUI.publish('one', {
      notificationOptions: { tag: 'updates', lang: 'ar', dir: 'rtl' },
    })
  )
  expect(await page.evaluate(() => noticesUI.notices[0]?.options)).toMatchObject({
    tag: 'updates',
    lang: 'ar',
    dir: 'rtl',
  })
})
test('an unavailable browser constructor falls back to in-app delivery', async ({
  page,
}) => {
  await mount(page, { native: true, throws: true })
  await page.evaluate(() => noticesUI.publish())
  await expect(page.locator('#item-one')).toBeAttached()
})
test('browser dismissal and teardown close only the owned handles', async ({ page }) => {
  await mount(page, { native: true })
  await page.evaluate(() => {
    noticesUI.publish()
    noticesUI.publish('two')
    noticesUI.dismiss('one')
  })
  await expect
    .poll(() => page.evaluate(() => noticesUI.notices.map((n) => n.closed)))
    .toEqual([true, false])
  await page.evaluate(() => noticesUI.unmount())
  expect(await page.evaluate(() => noticesUI.notices.map((n) => n.closed))).toEqual([
    true,
    true,
  ])
  expect(await page.evaluate(() => noticesUI.events)).toEqual(['dismiss-one'])
})
test('a timed or manually closed browser notice completes once', async ({ page }) => {
  await mount(page, { native: true })
  await page.evaluate(() => {
    noticesUI.publish('one', { duration: 80 })
    noticesUI.publish('two')
    noticesUI.notices[1].close()
  })
  await expect
    .poll(() => page.evaluate(() => noticesUI.events))
    .toEqual(['dismiss-two', 'timeout-one'])
  expect(await page.evaluate(() => noticesUI.notices.map((n) => n.closed))).toEqual([
    true,
    true,
  ])
})
test('actionable notifications stay in the app', async ({ page }) => {
  await mount(page, { native: true })
  await page.evaluate(() =>
    noticesUI.publish('one', { action: { label: 'Undo' }, cancel: { label: 'Cancel' } })
  )
  await expect(page.getByRole('button', { name: 'Undo' })).toBeAttached()
  expect(await page.evaluate(() => noticesUI.notices.length)).toBe(0)
})
test('updating a notification switches delivery without leaving its old presentation', async ({
  page,
}) => {
  await mount(page, { native: true })
  await page.evaluate(() => {
    noticesUI.publish()
    noticesUI.publish('one', { action: { label: 'Retry' } })
  })
  await expect(page.locator('#item-one')).toBeAttached()
  expect(await page.evaluate(() => noticesUI.notices[0]?.closed)).toBe(true)
  await page.evaluate(() => noticesUI.publish('one', { action: undefined }))
  await expect(page.locator('#item-one')).toHaveCount(0)
  expect(await page.evaluate(() => noticesUI.notices.map((n) => n.closed))).toEqual([
    true,
    false,
  ])
})
test('rich descriptions stay available in the app', async ({ page }) => {
  await mount(page, { native: true })
  await page.evaluate(() => noticesUI.rich())
  await expect(page.locator('#rich')).toHaveText('Delivery details')
})
test('the viewport hotkey and Escape dismiss a toast', async ({ page }) => {
  await one(page)
  await page.keyboard.press('Alt+t')
  await page.keyboard.press('Escape')
  await expect.poll(() => page.evaluate(() => noticesUI.events)).toEqual(['dismiss-one'])
})
test('a focused toast consumes Escape before the enclosing overlay', async ({ page }) => {
  await one(page, { overlay: true })
  await page.locator('#item-one').focus()
  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => noticesUI.events)).toEqual(['dismiss-one'])
})
test('Escape moves to a surviving toast instead of an outgoing action', async ({
  page,
}) => {
  await one(page)
  await page.evaluate(() => noticesUI.publish('two', { action: { label: 'Retry' } }))
  await page.locator('#item-two').focus()
  await page.keyboard.press('Escape')
  await expect(page.locator('#item-one')).toBeFocused()
})
test('only one matching viewport claims the shortcut', async ({ page }) => {
  await mount(page, { second: true })
  await page.evaluate(() => {
    noticesUI.publish()
    noticesUI.publish('another')
    noticesUI.publish('two', { toasterId: 'secondary' })
    noticesUI.publish('other', { toasterId: 'secondary' })
    document.addEventListener('focusin', ({ target }) => {
      if (target instanceof HTMLElement) noticesUI.events.push(target.id)
    })
  })
  await page.keyboard.press('Alt+t')
  expect(await page.evaluate(() => noticesUI.events)).toHaveLength(1)
  await expect(page.locator('output[data-open=true]')).toHaveCount(1)
})
test('viewport shortcuts leave editing and canceled events alone', async ({ page }) => {
  await one(page)
  await page.locator('#editor').focus()
  await page.keyboard.press('Alt+t')
  await expect(page.locator('#editor')).toBeFocused()
  expect(
    await page.evaluate(() => {
      document.getElementById('editor')!.blur()
      const event = new KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        code: 'KeyT',
        altKey: true,
      })
      event.preventDefault()
      document.dispatchEvent(event)
      return document.activeElement === document.body
    })
  ).toBe(true)
})
test('disabled swipe permits browser panning', async ({ page }) => {
  await mount(page)
  await page.evaluate(() => noticesUI.publish('one', { dismissible: false }))
  expect(
    await page.locator('#item-one').evaluate((node) => {
      for (let el: Element | null = node; el; el = el.parentElement)
        if (getComputedStyle(el).touchAction === 'none') return false
      return !node.querySelector('[style*="touch-action: none"]')
    })
  ).toBe(true)
})
test('a side viewport fits a narrow screen with its edge offset', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 })
  await one(page)
  const bounds = await page.locator('#primary').boundingBox()
  expect(bounds!.x).toBeGreaterThanOrEqual(0)
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320)
})
test('stacked toast offsets use unscaled heights', async ({ page }) => {
  await one(page, { scaled: true, expanded: true })
  await page.evaluate(() => noticesUI.publish('two'))
  await expect
    .poll(() =>
      page.evaluate(() => {
        const top = (id: string) =>
          document.getElementById(id)!.getBoundingClientRect().top
        return Math.abs(top('item-one') - top('item-two'))
      })
    )
    .toBe(37)
})
test('a zero-time swipe has a finite velocity', async ({ page }) => {
  await page.clock.setFixedTime(new Date())
  await mount(page)
  const bounds = await page.locator('#drag').boundingBox()
  await page.mouse.move(bounds!.x + 5, bounds!.y + 5)
  await page.mouse.down()
  await page.mouse.move(bounds!.x + 90, bounds!.y + 5)
  await page.mouse.up()
  expect(await page.evaluate(() => Number.isFinite(noticesUI.speed))).toBe(true)
})
test('an overlapping pointer start cannot leave selection disabled', async ({ page }) => {
  await mount(page)
  const bounds = await page.locator('#drag').boundingBox()
  await page.mouse.move(bounds!.x + 5, bounds!.y + 5)
  await page.mouse.down()
  await page
    .locator('#drag')
    .dispatchEvent('pointerdown', { pointerId: 1, button: 0, clientX: 12, clientY: 20 })
  await page.mouse.up()
  expect(
    await page.evaluate(() =>
      document.dispatchEvent(
        new Event('selectstart', { bubbles: true, cancelable: true })
      )
    )
  ).toBe(true)
})
test('a pointer release keeps the timer paused while a toast retains focus', async ({
  page,
}) => {
  await one(page, { duration: 500 })
  await page.locator('#item-one').focus()
  await page.locator('#primary').dispatchEvent('pointerdown')
  await page.locator('#primary').dispatchEvent('pointerup')
  await page.waitForTimeout(650)
  expect(await page.evaluate(() => noticesUI.events)).toEqual([])
  await page.locator('#editor').focus()
  await expect.poll(() => page.evaluate(() => noticesUI.events)).toEqual(['timeout-one'])
})
test('losing pointer capture releases the viewport timer', async ({ page }) => {
  await one(page, { duration: 500 })
  await page.locator('#primary').dispatchEvent('pointerdown')
  await page.locator('#primary').dispatchEvent('lostpointercapture')
  await expect.poll(() => page.evaluate(() => noticesUI.events)).toEqual(['timeout-one'])
})
