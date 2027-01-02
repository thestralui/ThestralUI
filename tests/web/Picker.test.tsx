import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'PickerCase' })
})

test('one wheel settlement skips the disabled row in the direction of travel', async ({
  page,
}) => {
  const viewport = page.getByTestId('departure-wheel-scroll')
  const edits = page.getByTestId('departure-edits')
  const summary = page.getByTestId('departure-summary')
  await expect(viewport).toBeVisible()
  const stopOnDisabled = () =>
    viewport.evaluate((node) => {
      node.scrollTop = node.clientHeight / 5
    })
  await stopOnDisabled()
  await expect(summary).toHaveText('Afternoon')
  await expect(edits).toHaveText('Changes: 1')
  await expect
    .poll(() => viewport.evaluate((node) => node.scrollTop / (node.clientHeight / 5)))
    .toBeCloseTo(2, 1)
  await stopOnDisabled()
  await expect(summary).toHaveText('Morning')
  await expect(edits).toHaveText('Changes: 2')
  await expect.poll(() => viewport.evaluate((node) => node.scrollTop)).toBe(0)
})

test('system choices expose disabled options and keep the selected key', async ({
  page,
}) => {
  const seat = page.getByTestId('seat-menu')
  await expect(seat.getByRole('option', { name: 'Middle' })).toBeDisabled()
  await seat.selectOption('window')
  await expect(page.getByTestId('seat-summary')).toHaveText('Window')
  const wheel = page.getByTestId('meal-wheel')
  await expect(wheel).toHaveRole('listbox')
  await expect(wheel.getByRole('option', { name: 'Vegan' })).toBeDisabled()
  await wheel.selectOption('veg')
  await expect(wheel).toHaveValue('veg')
  const bags = page.getByTestId('bags-inline')
  await expect(bags.getByRole('radio', { name: 'Two bags' })).toBeDisabled()
  await bags.getByRole('radio', { name: 'One bag' }).check()
  await expect(bags.getByRole('radio', { name: 'One bag' })).toBeChecked()
})

test('keyboard choices work across the shared wheel, menu and inline rows', async ({
  page,
}) => {
  const wheel = page.getByTestId('departure-wheel')
  await wheel.press('ArrowDown')
  await expect(page.getByTestId('departure-summary')).toHaveText('Afternoon')
  await wheel.press('End')
  await expect(page.getByTestId('departure-summary')).toHaveText('Overnight')
  await wheel.press('m')
  await expect(page.getByTestId('departure-summary')).toHaveText('Morning')
  const menu = page.getByTestId('meal-menu')
  await menu.press('Enter')
  await page.locator('[role="option"]').filter({ hasText: 'Vegetarian' }).click()
  await expect(menu).toContainText('Vegetarian')
  await page.getByTestId('cabin-business').click()
  await expect(page.getByTestId('cabin-business')).toHaveAttribute('aria-checked', 'true')
  const rtl = page.getByTestId('journey-rtl')
  await rtl.press('ArrowLeft')
  await expect(rtl).toHaveAttribute('aria-valuetext', /ذهاب وعودة.*٢/)
})
