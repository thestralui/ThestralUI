import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'InputAdornmentsCase' })
})

test('password actions retain pointer selection and follow the editor in tab order', async ({
  page,
}) => {
  const input = page.getByTestId('adorn-password')
  await input.fill('sample')
  await input.evaluate((node: HTMLInputElement) => node.setSelectionRange(1, 4))
  await page.getByRole('button', { name: 'Show password' }).click()
  await expect(input).toHaveAttribute('type', 'text')
  await expect(input).toHaveAttribute('autocomplete', 'current-password')
  await expect(input).toBeFocused()
  await page.keyboard.type('k')
  await expect(input).toHaveValue('skle')
  await input.press('Tab')
  const hide = page.getByRole('button', { name: 'Hide password' })
  await expect(hide).toBeFocused()
  await hide.press('Enter')
  await expect(input).toHaveAttribute('type', 'password')
  await expect(input).toHaveValue('skle')
  await expect(page.getByTestId('adorn-result')).toHaveText('No changes saved')
})

test('only the editor value reaches Form and Clear disables when empty', async ({
  page,
}) => {
  const distance = page.getByTestId('adorn-distance')
  const clear = page.getByRole('button', { name: 'Clear' })
  await page.getByText('Distance in kilometres').click()
  await expect(distance).toBeFocused()
  await distance.press('Tab')
  await expect(clear).toBeFocused()
  await clear.press('Space')
  await expect(distance).toHaveValue('')
  await expect(clear).toBeDisabled()
  await expect(clear).toHaveCSS('border-style', 'solid')
  await expect(clear).toHaveCSS('border-color', 'rgba(0, 0, 0, 0)')
  await expect(page.getByTestId('adorn-result')).toHaveText('No changes saved')
  await distance.fill('012')
  await page.getByTestId('adorn-save').click()
  await expect(page.getByTestId('adorn-result')).toHaveText('012 km · 30 min')
  await expect(page.getByTestId('adorn-disabled')).toBeDisabled()
  const reset = page.getByRole('button', { name: 'Reset' })
  await expect(reset).toBeDisabled()
  await expect(reset).toHaveCSS('border-style', 'solid')
  await expect(reset).toHaveCSS('border-color', 'rgba(0, 0, 0, 0)')
})

test('large text keeps units beside the value and moves the action below', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 1200 })
  await page.addStyleTag({
    content:
      'html, body, input, button, span, label { font-size: 30px !important; line-height: 1.3 !important }',
  })
  const distance = page.getByTestId('adorn-distance')
  const clear = page.getByRole('button', { name: 'Clear' })
  await expect
    .poll(async () => {
      const input = await distance.boundingBox()
      const button = await clear.boundingBox()
      return button!.y - (input!.y + input!.height)
    })
    .toBeGreaterThanOrEqual(0)
  const [start, input, end] = await Promise.all([
    page.getByText('About', { exact: true }).boundingBox(),
    distance.boundingBox(),
    page.getByText('km', { exact: true }).boundingBox(),
  ])
  const middle = input!.y + input!.height / 2
  for (const unit of [start!, end!]) {
    expect(unit.y).toBeLessThan(middle)
    expect(unit.y + unit.height).toBeGreaterThan(middle)
  }
  expect(start!.x + start!.width).toBeLessThanOrEqual(input!.x)
  expect(input!.x + input!.width).toBeLessThanOrEqual(end!.x)
  expect(await distance.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(
    true
  )
})

test('RTL units flank the numeric editor and a narrow action stays in bounds', async ({
  page,
}) => {
  const duration = page.getByTestId('adorn-rtl')
  const [start, input, end] = await Promise.all([
    page.getByText('نحو', { exact: true }).boundingBox(),
    duration.boundingBox(),
    page.getByText('دقيقة', { exact: true }).boundingBox(),
  ])
  expect(start!.x).toBeGreaterThanOrEqual(input!.x + input!.width - 1)
  expect(end!.x + end!.width).toBeLessThanOrEqual(input!.x + 1)
  await expect(duration).toHaveValue('٣٠')
  await page.setViewportSize({ width: 320, height: 680 })
  const show = page.getByRole('button', { name: 'Show password' })
  const bounds = await show.boundingBox()
  expect(bounds!.x).toBeGreaterThanOrEqual(0)
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320)
  await show.click()
  await expect(page.getByTestId('adorn-password')).toHaveAttribute('type', 'text')
})
