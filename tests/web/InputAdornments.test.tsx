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
  await expect(page.getByTestId('adorn-result')).toHaveText('No changes saved')
  await distance.fill('012')
  await page.getByTestId('adorn-save').click()
  await expect(page.getByTestId('adorn-result')).toHaveText('012 km · 30 min')
  await expect(page.getByTestId('adorn-disabled')).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Reset' })).toBeDisabled()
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
