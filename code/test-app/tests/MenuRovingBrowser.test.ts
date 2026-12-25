import { expect, test, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const roving: typeof import('./MenuRovingBrowser')
const load = browserCase('./MenuRovingBrowser.tsx', 'roving')
async function ready(page: Page, mode?: Parameters<typeof roving.render>[0]) {
  await load(page)
  await page.evaluate((mode) => roving.render(mode), mode)
  await expect(page.locator('#one')).toBeAttached()
}

async function focused(page: Page) {
  return page.evaluate(async () => {
    await new Promise((done) => {
      setTimeout(done, 30)
    })
    const active = document.activeElement
    return active?.shadowRoot?.activeElement?.id ?? active?.id
  })
}

test('arrow navigation uses the active element in the owning shadow root', async ({
  page,
}) => {
  await ready(page, 'shadow')
  await page.locator('#one').press('ArrowRight')
  expect(await focused(page)).toBe('two')
})

test('text fields keep their arrows during editing and composition', async ({ page }) => {
  await ready(page, 'input')
  const editor = page.locator('#one')
  await editor.focus()
  await editor.evaluate((el) => (el as HTMLInputElement).setSelectionRange(1, 1))
  await editor.press('ArrowRight')
  expect(await focused(page)).toBe('one')
  expect(await editor.evaluate((el) => (el as HTMLInputElement).selectionStart)).toBe(2)
  await page.locator('#two').focus()
  await page
    .locator('#two')
    .dispatchEvent('keydown', { key: 'ArrowRight', isComposing: true })
  expect(await focused(page)).toBe('two')
})

test('a queued arrow skips a destination disabled before focus moves', async ({
  page,
}) => {
  await ready(page)
  await page.locator('#one').focus()
  await page.locator('#one').evaluate((el) => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    roving.render('disabled')
  })
  expect(await focused(page)).toBe('three')
})

test('programmatic group entry keeps the scroll position and does not force a focus ring', async ({
  page,
}) => {
  await ready(page, 'entry')
  await page
    .locator('#group')
    .evaluate((node) => (node as HTMLElement).focus({ preventScroll: true }))
  expect(await focused(page)).toBe('one')
  expect(await page.evaluate(() => scrollY)).toBe(0)
  expect(await page.evaluate(() => roving.focusCalls)).toEqual([{ preventScroll: true }])
})

test('a mousedown without a transfer cannot poison the next keyboard entry', async ({
  page,
}) => {
  await ready(page)
  const group = page.locator('#group')
  await group.dispatchEvent('mousedown', { button: 0 })
  await group.dispatchEvent('mouseup', { button: 0 })
  await group.focus()
  expect(await focused(page)).toBe('one')
})

test('removing a focused item restores focus to a live peer', async ({ page }) => {
  await ready(page)
  await page.locator('#two').focus()
  await page.evaluate(() => roving.render('removed'))
  expect(['one', 'three']).toContain(await focused(page))
})

test('pointer presses only report actual focus events, including focus exit', async ({
  page,
}) => {
  await ready(page)
  await page.locator('#two').click()
  await page.evaluate(() => roving.after.focus())
  expect(await page.evaluate(() => roving.sources)).toEqual(['focus', 'blur'])
  expect(await page.evaluate(() => roving.reasons)).toEqual([
    'trigger-focus',
    'focus-out',
  ])
})
