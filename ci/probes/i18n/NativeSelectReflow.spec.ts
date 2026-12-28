import { expect, test } from '@playwright/test'
import { mountCase } from './mount-case'

test('the native HTML select fits a multiline AX5 value and keeps keyboard and form selection', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await mountCase(page, 'NativeSelectReflowCase')
  await page.addStyleTag({ content: 'select { font-size: 1rem !important }' })
  const control = page.getByRole('combobox', { name: 'Destination' })
  await expect(control).toHaveValue('bay')
  const compact = (await control.boundingBox())!
  const compactIndent = await control.evaluate(
    (field) => getComputedStyle(field).textIndent
  )
  await control.focus()
  await page.locator('html').evaluate((el) => (el.style.fontSize = '357.1%'))
  const mirroredValue = control.locator('..').locator('[aria-hidden="true"]:visible')
  const visibleValue = control.or(mirroredValue).last()
  await expect(visibleValue).toHaveCSS('white-space', 'break-spaces')
  await expect(visibleValue).toBeVisible()
  const longValue = (await control.boundingBox())!
  if (await mirroredValue.count()) {
    await expect(mirroredValue).toHaveText('The bay and the hills near the old port')
    const lines = await mirroredValue.evaluate((text) => {
      const range = document.createRange()
      range.selectNodeContents(text)
      return [...range.getClientRects()].map((line) => ({
        left: line.left,
        right: line.right,
        top: line.top,
        endY: line.y + line.height,
      }))
    })
    expect(lines.length).toBeGreaterThan(1)
    for (const line of lines) {
      expect(line.left).toBeGreaterThanOrEqual(longValue.x)
      expect(line.right).toBeLessThanOrEqual(longValue.x + longValue.width)
      expect(line.top).toBeGreaterThanOrEqual(longValue.y)
      expect(line.endY).toBeLessThanOrEqual(longValue.y + longValue.height)
    }
  }
  expect(longValue.x).toBeGreaterThanOrEqual(0)
  expect(longValue.x + longValue.width).toBeLessThanOrEqual(320)
  await expect(control).toBeFocused()
  await control.press('l')
  await expect(control).toHaveValue('lake')
  if (await mirroredValue.count()) await expect(mirroredValue).toHaveText('Lake')
  expect(
    await control.evaluate((el: HTMLSelectElement) => new FormData(el.form!).get(el.name))
  ).toBe('lake')
  expect(longValue.height).toBeGreaterThan((await control.boundingBox())!.height)
  await control.selectOption('bay')
  await page.locator('html').evaluate((el) => (el.style.fontSize = ''))
  await expect
    .poll(async () => (await control.boundingBox())!.height)
    .toBe(compact.height)
  await expect(control).toHaveCSS('text-indent', compactIndent)
})
