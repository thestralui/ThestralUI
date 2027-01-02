import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'NumberFieldCase' })
})

test('edits a localized selection and submits exact German and Indian decimals', async ({
  page,
}) => {
  const mass = page.getByTestId('number-mass')
  const amount = page.getByTestId('number-amount')
  await expect(mass).toHaveAttribute('inputmode', 'decimal')
  await expect(amount).toHaveAccessibleName('Amount (INR)')
  await expect(amount).toHaveValue('₹1,23,456.70')
  await page.getByText('Mass adjustment (kg)', { exact: true }).click()
  await expect(mass).toBeFocused()
  await mass.fill('1.234,50')
  await mass.press('End')
  await mass.press('Shift+ArrowLeft')
  await mass.press('Shift+ArrowLeft')
  await page.keyboard.insertText('05')
  await amount.focus()
  await expect(mass).toHaveValue('1.234,05')
  await expect(amount).toHaveValue('123456.70')
  const grouped = '₹12,34,56,78,90,12,34,56,78,90,12,345.70'
  await amount.fill(grouped)
  // Submit directly from the editor. The formatted preview must not move
  // the button out from under the pointer between press and release.
  await page.getByTestId('number-submit').click()
  await expect(amount).toHaveValue(grouped)
  await expect(page.getByTestId('number-result')).toHaveText(
    '1234.05 kg · INR 1234567890123456789012345.70'
  )
})

test('implicit submit blocks a trailing decimal before blur and returns focus', async ({
  page,
}) => {
  const mass = page.getByTestId('number-mass')
  const result = page.getByTestId('number-result')
  await mass.fill('12,3')
  await mass.fill('14,')
  await expect(page.getByText('Enter a number')).toHaveCount(0)
  await mass.press('Enter')
  await expect(result).toHaveText('Awaiting review')
  await expect(mass).toBeFocused()
  await expect(mass).toHaveAccessibleDescription(/Enter a number/)
  await mass.press('Escape')
  await expect(mass).toHaveValue('12,3')
  await mass.press('Enter')
  await expect(result).toHaveText('12.3 kg · INR 123456.70')
})

test('French thin spaces and an RTL negative currency keep their order on blur', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 })
  const distance = page.getByTestId('number-distance')
  await distance.fill('12\u202f345,60')
  await distance.blur()
  await expect(distance).toHaveValue('12\u202f345,60')
  const cost = page.getByTestId('number-cost')
  await cost.fill('-١٢٣٤٫٥٦٠')
  await cost.blur()
  await expect(cost).toHaveValue(/-\u200f?١٬٢٣٤٫٥٦٠\s*د\.ك\./)
  const bounds = await cost.boundingBox()
  expect(bounds!.x).toBeGreaterThanOrEqual(0)
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320)
})
