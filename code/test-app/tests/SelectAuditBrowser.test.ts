import { test, expect, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const selectAudit: typeof import('./SelectAuditBrowser')
const load = browserCase('./SelectAuditBrowser.tsx', 'selectAudit')
async function ready(page: Page, mode: Parameters<typeof selectAudit.render>[0]) {
  await load(page)
  await page.evaluate((mode) => selectAudit.render(mode), mode)
  return page.getByRole('combobox')
}
for (const mode of ['groups', 'ungrouped'] as const) {
  test('one native web select owns ' + mode + ' options', async ({ page }) => {
    await ready(page, mode)
    expect(await page.locator('select').count()).toBe(1)
    expect(await page.locator('select option').count()).toBe(3)
  })
}
test('disabling the native trigger disables form participation', async ({ page }) => {
  const field = await ready(page, 'disabled')
  expect(await field.isDisabled()).toBe(true)
  expect(
    await page
      .locator('form')
      .evaluate((form: HTMLFormElement) => new FormData(form).has('fruit'))
  ).toBe(false)
})
test('a native placeholder never selects or submits the first real option', async ({
  page,
}) => {
  const field = await ready(page, 'empty')
  expect(await field.inputValue()).toBe('')
  expect(await field.locator('option:checked').innerText()).toBe('Pick a fruit')
  expect(
    await page
      .locator('form')
      .evaluate((form: HTMLFormElement) => new FormData(form).get('fruit'))
  ).toBe('')
})
test('native accessible names do not repeat the current selected value', async ({
  page,
}) => {
  const field = await ready(page, 'unlabelled')
  expect(await field.getAttribute('aria-label')).not.toBe('Red Apple')
  await expect(field).not.toHaveAccessibleName('Red Apple')
})
test('a slotted native trigger never creates a second hidden tab stop', async ({
  page,
}) => {
  await ready(page, 'slotted')
  expect(await page.locator('label button').count()).toBe(0)
})
test('a slotted button retains the handlers required to open a list', async ({
  page,
}) => {
  const button = await ready(page, 'trigger')
  await button.click()
  await expect(page.getByRole('option')).toHaveCount(3)
})
test('a slotted inline option commits on click', async ({ page }) => {
  const button = await ready(page, 'item')
  await button.click()
  await page.getByRole('option', { name: 'Green Pear' }).click()
  expect(await page.evaluate(() => selectAudit.changes)).toEqual(['pear'])
})
for (const mode of ['lazy', 'adapt'] as const) {
  test(
    'the ' + mode + ' trigger has a display label before the first open',
    async ({ page }) => {
      const button = await ready(page, mode)
      await expect(button).toHaveText('Red Apple')
    }
  )
}
test('a space continues a multiword query instead of selecting the current option', async ({
  page,
}) => {
  const button = await ready(page, 'typeahead')
  await button.press('ArrowDown')
  await expect(page.getByRole('option').first()).toBeVisible()
  await page.keyboard.type('red ')
  expect(await page.evaluate(() => selectAudit.changes)).toEqual([])
  await expect(page.getByRole('listbox')).toBeVisible()
})
test('adding another option preserves the active item', async ({ page }) => {
  const button = await ready(page, 'active')
  await button.click()
  const option = page.getByRole('option', { name: 'Green Pear' })
  await option.focus()
  await expect(option).toBeFocused()
  await page.evaluate(() => selectAudit.render('active', true))
  await expect(page.getByRole('option')).toHaveCount(4)
  await page.evaluate(
    () =>
      new Promise<void>((r) => {
        requestAnimationFrame(() => requestAnimationFrame(() => r()))
      })
  )
  expect(await option.evaluate((el) => document.activeElement === el)).toBe(true)
})
test('the floating list follows a trigger moving in an inner scroller', async ({
  page,
}) => {
  const button = await ready(page, 'anchor')
  await button.click()
  const list = page.getByRole('listbox')
  await expect(list).toBeVisible()
  await page.evaluate(
    () =>
      new Promise<void>((r) => {
        requestAnimationFrame(() => requestAnimationFrame(() => r()))
      })
  )
  const offset = async () =>
    await list.evaluate(
      (el) =>
        el.getBoundingClientRect().top -
        document.querySelector('[role=combobox]')!.getBoundingClientRect().top
    )
  const initial = await offset()
  await page.locator('#scroller').evaluate((el) => (el.scrollTop = 48))
  await expect.poll(offset).toBe(initial)
})

test('an extra-large native select leaves room for text in an 80px card', async ({
  page,
}) => {
  await load(page)
  await page.evaluate(() => selectAudit.renderNative('ltr'))
  const inset = await page.getByRole('combobox').evaluate((field) => {
    const style = getComputedStyle(field)
    return [
      style.paddingLeft,
      style.paddingRight,
      style.borderLeftWidth,
      style.borderRightWidth,
    ].reduce((total, value) => total + parseFloat(value), 0)
  })
  expect(inset).toBeLessThan(80)
})

test('an RTL native select reserves its arrow inset on the left', async ({ page }) => {
  await load(page)
  await page.evaluate(() => selectAudit.renderNative('rtl'))
  const field = page.getByRole('combobox')
  await expect(field).toHaveCSS('direction', 'rtl')
  const [left, right] = await field.evaluate((node) => {
    const style = getComputedStyle(node)
    return [parseFloat(style.paddingLeft), parseFloat(style.paddingRight)]
  })
  expect(left).toBeGreaterThan(right)
})
