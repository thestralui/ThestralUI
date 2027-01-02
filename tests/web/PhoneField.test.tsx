import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'PhoneFieldCase' })
})

test('typing formats the local number while Form receives international values', async ({
  page,
}) => {
  const mobile = page.getByTestId('phone-mobile')
  const country = page.getByRole('combobox', { name: 'Mobile country or region' })
  await expect(country).toHaveValue('IN')
  await expect(country.locator('option:checked')).toHaveText('India +91')
  // Both looks keep the native menu with Select's inset disclosure arrow.
  for (const picker of [country, page.getByTestId('phone-backup-country')]) {
    await expect(picker).toHaveCSS('appearance', 'none')
    const button = picker.locator('..')
    await expect(button).toHaveCSS('background-image', /linear-gradient/)
    await expect(button).toHaveCSS('padding-inline-start', '16px')
    await expect(button).toHaveCSS('padding-inline-end', '36px')
  }
  await expect(country.locator('..').locator('span')).toHaveText('IN +91')
  await expect(mobile).toHaveAttribute('type', 'tel')
  await expect(mobile).toHaveAttribute('inputmode', 'tel')
  await expect(mobile).toHaveAttribute('autocomplete', 'tel')
  await page.getByText('Mobile number', { exact: true }).click()
  await expect(mobile).toBeFocused()
  await mobile.pressSequentially('9876543210')
  await expect(page.getByTestId('phone-value')).toHaveText('+919876543210')
  await expect(mobile).toHaveValue(/\d\D+\d/)
  await mobile.press('End')
  await mobile.press('Backspace')
  await expect(page.getByTestId('phone-value')).toHaveText('+91987654321')
  await mobile.press('0')
  await page.getByTestId('phone-submit').click()
  await expect(page.getByTestId('phone-result')).toHaveText(
    '+919876543210 · +442079460958'
  )
})

test('a selected dialling code and an international paste update the same field', async ({
  page,
  context,
  browserName,
}) => {
  const mobile = page.getByTestId('phone-mobile')
  const country = page.getByRole('combobox', { name: 'Mobile country or region' })
  await country.focus()
  await country.press('a')
  await expect(country).toHaveValue('AF')
  await expect(country.locator('option:checked')).toHaveText('Afghanistan +93')
  await expect(country.locator('..').locator('span')).toHaveText('AF +93')
  await country.selectOption('GB')
  await expect(country.locator('option:checked')).toHaveText('United Kingdom +44')
  await country.focus()
  await country.press('Tab')
  await expect(mobile).toBeFocused()
  await mobile.fill('020 7946 0958')
  await expect(page.getByTestId('phone-value')).toHaveText('+442079460958')
  await mobile.selectText()
  const international = '+1 (202) 555-0123'
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.evaluate((number) => navigator.clipboard.writeText(number), international)
    await mobile.press('ControlOrMeta+v')
  } else {
    await page.keyboard.insertText(international)
  }
  await expect(country).toHaveValue('US')
  await expect(country.locator('option:checked')).toContainText('+1')
  await expect(mobile).toBeFocused()
  await expect(page.getByTestId('phone-value')).toHaveText('+12025550123')
  await expect(
    page.getByRole('combobox', { name: 'Office country or region' })
  ).toHaveValue('GB')
})

test('RTL keeps telephone digits in order and disabled fields lock both controls', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 })
  const rtl = page.getByTestId('phone-rtl')
  await expect(rtl).toHaveValue('١٠\u200e \u200e٠١٢٣٤٥٦٧')
  // Measure the visual order of the input's text using the same paragraph
  // direction. An LTR computed style alone won't keep the first group left.
  const groups = await rtl.evaluate((input: HTMLInputElement) => {
    const line = document.createElement('span')
    line.style.direction = getComputedStyle(input).direction
    line.style.display = 'inline-block'
    line.style.whiteSpace = 'pre'
    line.textContent = input.value
    document.body.append(line)
    const x = (index: number) => {
      const range = document.createRange()
      range.setStart(line.firstChild!, index)
      range.setEnd(line.firstChild!, index + 1)
      return range.getBoundingClientRect().left
    }
    const positions = [x(0), x(input.value.length - 1)]
    line.remove()
    return positions
  })
  expect(groups[0]).toBeLessThan(groups[1])
  await rtl.fill('+٩١ ٩٨٧٦٥ ٤٣٢١٠')
  await expect(rtl).toHaveValue('٩٨٧٦٥\u200e \u200e٤٣٢١٠')
  await expect(rtl).toHaveCSS('direction', 'ltr')
  const country = page.getByRole('combobox', { name: 'البلد أو المنطقة' })
  await expect(country).toHaveValue('IN')
  for (const control of [country, rtl]) {
    const box = await control.boundingBox()
    expect(box!.x).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width).toBeLessThanOrEqual(320)
  }
  await expect(page.getByTestId('phone-disabled')).toBeDisabled()
  await expect(
    page.getByRole('combobox', { name: 'Support country or region' })
  ).toBeDisabled()
})

test('a middle edit keeps the caret and Backspace crosses formatting marks', async ({
  page,
}) => {
  const mobile = page.getByTestId('phone-mobile')
  await mobile.fill('+1 202 555 0123')
  await expect(mobile).toHaveValue('(202) 555-0123')
  await mobile.evaluate((node: HTMLInputElement) => node.setSelectionRange(6, 9))
  await page.keyboard.type('678')
  await expect(page.getByTestId('phone-value')).toHaveText('+12026780123')
  await mobile.fill('202')
  await expect(mobile).toHaveValue('(202)')
  await mobile.press('End')
  await mobile.press('Backspace')
  await expect(mobile).toHaveValue('20')
})
