import { expect, test, type Locator, type Page } from '@playwright/test'
import { mountCase } from './mount-case'

async function fitsPage(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  )
  expect(overflow, 'localized page overflows horizontally').toBeLessThanOrEqual(1)
}

async function textLines(row: Locator) {
  return row.evaluate((el) => {
    const range = document.createRange()
    range.selectNodeContents(el)
    const lines = Array.from(range.getClientRects())
    const bounds = el.getBoundingClientRect()
    return {
      count: new Set(lines.map((line) => Math.round(line.top))).size,
      outside: lines.some(
        (line) => line.left < bounds.left - 1 || line.right > bounds.right + 1
      ),
    }
  })
}

for (const lang of ['ar', 'ja', 'de'] as const) {
  test(`${lang} rows wrap and controls keep their focus at narrow widths and layout zoom`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await mountCase(page, 'ReflowCase', lang)
    const row = page.getByTestId('localized-row')
    await expect(row).toHaveCSS('direction', lang === 'ar' ? 'rtl' : 'ltr')
    const input = page.getByRole('textbox')
    let draft = 'RV-203'
    await input.fill(draft)
    for (const [width, zoom] of [
      [320, 1],
      [640, 2],
      [1280, 4],
    ]) {
      await page.setViewportSize({ width, height: 700 })
      await page.locator('html').evaluate((el, scale) => {
        el.style.zoom = String(scale)
      }, zoom)
      await fitsPage(page)
      const lines = await textLines(row)
      expect(lines.count, 'long localized row wraps onto multiple lines').toBeGreaterThan(
        1
      )
      expect(lines.outside, 'localized text is clipped or extends outside its row').toBe(
        false
      )
      await expect(input).toBeFocused()
      await expect(input).toHaveValue(draft)
      // CSS zoom can move the field below the fold. Typing reveals the active caret.
      await page.keyboard.type(String(zoom))
      draft += zoom
      await expect(input).toHaveValue(draft)
      await expect(input).toBeInViewport()
    }
  })
}

test('Arabic navigation keeps its reading and keyboard focus order at 320px', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await mountCase(page, 'ReflowCase', 'ar')
  const links = page.getByRole('navigation').getByRole('link')
  const names = ['الرئيسية', 'الحساب', 'الفواتير']
  await expect(links).toHaveText(names)
  const tab =
    browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  let previousLeft = 320
  for (const name of names) {
    await page.keyboard.press(tab)
    const link = page.getByRole('link', { name, exact: true })
    await expect(link).toBeFocused()
    const bounds = await link.boundingBox()
    expect(bounds!.x).toBeLessThan(previousLeft)
    previousLeft = bounds!.x
  }
  await fitsPage(page)
})

test('long Arabic modal scrolls internally at 2× zoom and returns focus on close', async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 520 })
  await mountCase(page, 'ReflowCase', 'ar')
  await page.locator('html').evaluate((el) => {
    el.style.zoom = '2'
  })
  const trigger = page.getByRole('button', { name: 'تفاصيل الحساب' })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'تفاصيل الحساب' })
  await expect(dialog).toHaveCSS('direction', 'rtl')
  const box = (await dialog.boundingBox())!
  expect(box.y).toBeGreaterThanOrEqual(-1)
  expect(box.y + box.height).toBeLessThanOrEqual(521)
  expect(
    await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)
  ).toBeLessThanOrEqual(1)
  expect(
    await dialog.evaluate((el) => el.scrollHeight - el.clientHeight)
  ).toBeGreaterThan(0)
  const initialOffset = await page.evaluate(() => window.scrollY)
  await dialog.hover()
  await page.mouse.wheel(0, 180)
  await expect.poll(() => dialog.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  expect(await page.evaluate(() => window.scrollY)).toBe(initialOffset)
  await dialog.getByRole('button', { name: 'إغلاق' }).click()
  await expect(trigger).toBeFocused()
  await fitsPage(page)
})
