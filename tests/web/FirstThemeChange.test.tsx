import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('typing through the first theme change keeps the input and its focus', async ({
  page,
}) => {
  await setupPage(page, { name: 'FirstThemeChangeCase', type: 'useCase' })
  const input = page.getByRole('textbox', { name: 'Draft' })
  const themeName = page.getByTestId('first-theme-name')
  await expect(themeName).toHaveText('light')
  const original = await input.elementHandle()
  await input.focus()
  await page.keyboard.type('draft')
  await expect(themeName).toHaveText('dark_red')
  expect(await input.evaluate((node, first) => node === first, original)).toBe(true)
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('draft')
})

test('the first hover theme keeps the focused Popover trigger attached', async ({
  page,
}) => {
  await setupPage(page, { name: 'TabHoverAnimationCase', type: 'useCase' })
  const trigger = page.getByTestId('tab-tab-b')
  const original = await trigger.elementHandle()
  await trigger.focus()
  await trigger.hover()
  await expect(page.getByTestId('slide-content')).toHaveAttribute('data-tab', 'Tab B')
  expect(await trigger.evaluate((node, first) => node === first, original)).toBe(true)
  await expect(trigger).toBeFocused()
})
