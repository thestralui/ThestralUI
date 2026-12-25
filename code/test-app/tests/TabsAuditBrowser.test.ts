import { test, expect, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const tabs: typeof import('./TabsAuditBrowser')
const load = browserCase('./TabsAuditBrowser.tsx', 'tabs')
async function ready(page: Page, mode: Parameters<typeof tabs.render>[0]) {
  await load(page)
  await page.evaluate((mode) => tabs.render(mode), mode)
  const all = page.getByRole('tab')
  await expect(all.first()).toBeVisible()
  return all
}
test('a modified link click preserves the selected tab', async ({ page }) => {
  const all = await ready(page, 'link')
  await all.nth(1).dispatchEvent('click', { metaKey: true, button: 0 })
  expect(await page.evaluate(() => tabs.events)).toEqual([])
})
test('keyboard activation calls onPress and respects its cancellation', async ({
  page,
}) => {
  const all = await ready(page, 'manual')
  await all.nth(1).press('Enter')
  expect(await page.evaluate(() => tabs.events)).toEqual(['press'])
})
test('automatic focus waits for a pointer press that can be canceled', async ({
  page,
}) => {
  const all = await ready(page, 'cancel')
  await all.nth(1).click()
  expect(await page.evaluate(() => tabs.events)).toEqual(['press'])
})
test('a click on a deferred controlled tab makes just one selection request', async ({
  page,
}) => {
  const all = await ready(page, 'deferred')
  await all.nth(1).click()
  expect(
    await page.evaluate(() => tabs.events.filter((e) => e.startsWith('select')))
  ).toEqual(['select second'])
})
test('modified arrows stay available to application shortcuts', async ({ page }) => {
  const all = await ready(page, 'arrows')
  await all.first().focus()
  expect(
    await all.first().evaluate((el) =>
      el.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        })
      )
    )
  ).toBe(true)
})
test('arrows start at the newly disabled tab rather than the list boundary', async ({
  page,
}) => {
  const all = await ready(page, 'arrows')
  await all.nth(1).focus()
  await page.evaluate(() => tabs.render('arrows', true))
  await page.keyboard.press('ArrowRight')
  await expect(all.nth(2)).toBeFocused()
})
test('a CSS direction override controls horizontal arrow order', async ({ page }) => {
  const all = await ready(page, 'rtl')
  await all.nth(1).press('ArrowRight')
  await expect(all.first()).toBeFocused()
})
test('tab values containing spaces yield single ID references', async ({ page }) => {
  const all = await ready(page, 'labels')
  const controls = await all.first().getAttribute('aria-controls')
  expect(controls).toBeTruthy()
  expect(controls).not.toMatch(/\s/)
  expect(controls).toBe(await page.getByRole('tabpanel').getAttribute('id'))
})
test('two lists sharing a selection keep distinct tab IDs', async ({ page }) => {
  const all = await ready(page, 'mirrored')
  const ids = await all.evaluateAll((nodes) => nodes.map((node) => node.id))
  expect(new Set(ids).size).toBe(6)
  expect(ids).toContain(await page.getByRole('tabpanel').getAttribute('aria-labelledby'))
})
test('a tab only references a panel while that panel is mounted', async ({ page }) => {
  const all = await ready(page, 'arrows')
  expect(await all.nth(1).getAttribute('aria-controls')).toBeNull()
  await all.nth(1).press('Enter')
  await expect(page.getByRole('tabpanel')).toHaveText('Billing')
  expect(await all.nth(1).getAttribute('aria-controls')).toBe(
    await page.getByRole('tabpanel').getAttribute('id')
  )
})
test('custom IDs are used by both sides of the tab association', async ({ page }) => {
  const all = await ready(page, 'custom')
  expect(await all.first().getAttribute('aria-controls')).toBe('my-panel')
  expect(await page.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(
    'my-trigger'
  )
})
for (const mode of ['measure', 'transform'] as const) {
  test(
    mode === 'measure'
      ? 'indicator measurements use the common list origin'
      : 'indicator follows a tab moved by CSS transform',
    async ({ page }) => {
      const all = await ready(page, mode)
      const second = all.nth(1)
      await expect
        .poll(() => page.evaluate(() => tabs.positions.length))
        .toBeGreaterThan(0)
      if (mode === 'transform')
        await second.evaluate(
          (el: HTMLElement) => (el.style.transform = 'translateX(50px)')
        )
      const expected = await second.evaluate(
        (el) =>
          el.getBoundingClientRect().left -
          el.closest('[role=tablist]')!.getBoundingClientRect().left
      )
      await expect
        .poll(() => page.evaluate(() => tabs.positions.at(-1)?.x))
        .toBe(expected)
    }
  )
}

test('a custom headless tab exposes its disabled state', async ({ page }) => {
  await load(page)
  await page.evaluate(() => tabs.disabledCustomTab())
  expect(await page.getByRole('tab').getAttribute('aria-disabled')).toBe('true')
})
