import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const inlineContent: typeof import('./InlineContentBrowser')
const load = browserCase('./InlineContentBrowser.tsx', 'inlineContent')

test.beforeEach(async ({ page }) => {
  await load(page)
  await page.evaluate(() => inlineContent.show())
})
test('measurement callbacks receive a measurable host', async ({ page }) => {
  expect(await page.evaluate(() => inlineContent.measurable)).toBe(true)
})
test('a sizing sample stays out of focus, selection and auto direction', async ({
  page,
}) => {
  const result = await page.evaluate(() => inlineContent.inspect())
  expect(result.focus).not.toBe('ghost')
  expect(result.direction).toBe('rtl')
  expect(result.language.trim()).toBe('مرحبا')
  const match = await page.evaluate(() => {
    const selection = window.getSelection()!
    selection.collapse(document.body, 0)
    const find = (window as Window & { find?: (text: string) => boolean }).find
    if (!find) return document.getElementById('sample')?.inert
    return find.call(window, 'w') && selection.anchorNode?.parentElement?.id === 'dots'
  })
  expect(match).toBe(true)
})

test('inline dots, links and spaces keep the text around them on the same line', async ({
  page,
}) => {
  const result = await page.evaluate(() => inlineContent.inspect())
  expect(result.dots).toEqual([
    ['SPAN', 'inline-flex'],
    ['SPAN', 'inline-flex'],
  ])
  expect(result.space).toBe('inline-flex')
  expect(result.select).not.toBe('none')
  expect(result.overlap).not.toBe('inline')
})
test('unbroken labels and revealed captions fit a narrow row', async ({ page }) => {
  const result = await page.evaluate(() => inlineContent.inspect())
  expect(result.narrow).toBeLessThanOrEqual(100)
  expect(result.revealed).toBeLessThanOrEqual(90)
  expect(result.reserved).toBeGreaterThan(30)
})
test('the spinner rotates inside its viewport and retains the chosen ink', async ({
  page,
}) => {
  const result = await page.evaluate(() => inlineContent.inspect())
  expect(result.spinner).toBe('rgb(144, 32, 10)')
  expect(result.scroll).toEqual([20, 20])
})

test('styled spinner wrappers pass explicit colors to each ring', async ({ page }) => {
  await page.evaluate(() => inlineContent.showStrokes())
  expect(
    await page
      .locator('main svg circle:first-child')
      .evaluateAll((circles) => circles.map((circle) => getComputedStyle(circle).stroke))
  ).toEqual(['rgb(144, 32, 10)', 'rgb(0, 128, 128)', 'rgb(11, 33, 44)', 'rgb(255, 0, 0)'])
})

test('decorative rules expose no separator orientation', async ({ page }) => {
  expect(await page.locator('#rule').getAttribute('aria-orientation')).toBeNull()
})
test('small clipped shapes keep their expanded pointer area', async ({ page }) => {
  const box = (await page.locator('#small').boundingBox())!
  await page.mouse.click(box.x - 5, box.y + 5)
  expect(await page.evaluate(() => inlineContent.pressed)).toBe(1)
})
test('progress retains its fill in high contrast and print', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  const [track, fill] = await page.evaluate(() => inlineContent.inspect().colors)
  expect(track).not.toBe(fill)
  await page.emulateMedia({ forcedColors: 'none', media: 'print' })
  await expect(page.locator('#track')).toHaveCSS('print-color-adjust', 'exact')
  const [paper, ink] = await page.evaluate(() => inlineContent.inspect().colors)
  expect(paper).not.toBe(ink)
})
