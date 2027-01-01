import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'CodeInputCase' })
})

test('one OTP tab stop supports selection replacement and hardware deletion', async ({
  page,
}) => {
  const input = page.getByTestId('code-drawn')
  await expect(input).toHaveAttribute('autocomplete', 'one-time-code')
  await expect(input).toHaveAttribute('inputmode', 'numeric')
  await expect(input).toHaveAccessibleName('Verification code')
  const cells = page.getByTestId('code-drawn-cells')
  await expect(cells).toBeVisible()
  expect(await cells.boundingBox()).toEqual(await input.boundingBox())
  await page.getByText('Verification code', { exact: true }).click()
  await expect(input).toBeFocused()
  await input.fill('012345')
  const count = page.getByTestId('code-completions')
  await expect(count).toHaveText('Completed entries: 1')
  await input.press('End')
  await input.press('ArrowLeft')
  await input.press('Shift+ArrowLeft')
  await input.press('Shift+ArrowLeft')
  await page.keyboard.insertText('٧-٨')
  await expect(input).toHaveValue('012785')
  await expect(count).toHaveText('Completed entries: 2')
  await input.press('Backspace')
  await expect(input).toHaveValue('01275')
  await page.keyboard.type('8')
  await expect(input).toHaveValue('012785')
  await expect(count).toHaveText('Completed entries: 3')
  await input.press('Tab')
  const recovery = page.getByTestId('code-system')
  await expect(recovery).toBeFocused()
  await recovery.fill('aB-04 8c')
  await expect(recovery).toHaveValue('AB048C')
  await recovery.press('Tab')
  await expect(page.getByTestId('code-masked')).toBeFocused()
})

test('pasting a formatted code into a selection keeps the surrounding digits', async ({
  page,
  context,
  browserName,
}) => {
  const input = page.getByTestId('code-drawn')
  await input.fill('123456')
  await input.evaluate((node: HTMLInputElement) => node.setSelectionRange(1, 5))
  const replacement = '००- ७८'
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.evaluate((text) => navigator.clipboard.writeText(text), replacement)
    await input.press('ControlOrMeta+v')
  } else {
    // Other engines do not expose clipboard permissions to the driver.
    await page.keyboard.insertText(replacement)
  }
  await expect(input).toHaveValue('100786')
  await expect(input).toBeFocused()
})

test('narrow layouts preserve focus, direction and the original editor', async ({
  page,
}) => {
  const input = page.getByTestId('code-rtl')
  await input.focus()
  await input.fill('٠٣-٥٤')
  await expect(input).toHaveValue('0354')
  await expect(input).toHaveCSS('direction', 'ltr')
  await input.press('ArrowLeft')
  await page.setViewportSize({ width: 320, height: 700 })
  await page.getByTestId('code-rtl-field').evaluate((node) => {
    node.style.setProperty('width', '120px')
  })
  await expect(page.getByTestId('code-rtl-cells')).toBeHidden()
  await expect(input).toBeFocused()
  await page.keyboard.type('9')
  await expect(input).toHaveValue('03594')
  const masked = page.getByTestId('code-masked')
  await expect(masked).toHaveAttribute('type', 'password')
  await expect(masked).toHaveValue('01')
  await expect(page.getByTestId('code-masked-cells')).not.toContainText('01')
})
