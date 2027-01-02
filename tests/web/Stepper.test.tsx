import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('holding stops at a bound and leaving cancels repeat', async ({
  page,
  browserName,
}) => {
  await setupPage(page, { type: 'useCase', name: 'StepperCase' })
  const more = page.getByTestId('guests-increase')
  const less = page.getByTestId('guests-decrease')
  const value = page.getByTestId('guests-value')
  await more.hover()
  await page.mouse.down()
  await expect(value).toHaveText('12')
  await page.mouse.up()
  await expect(more).toBeDisabled()
  await less.press('Home')
  await expect(less).toBeDisabled()
  await more.hover()
  await page.mouse.down()
  await page.mouse.move(0, 0)
  await page.waitForTimeout(550)
  await page.mouse.up()
  await expect(value).toHaveText('1')
  await more.focus()
  // On macOS WebKit, Option-Tab includes buttons in sequential navigation.
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
  const bags = page.getByTestId('bags-host').getByRole('button').last()
  await expect(bags).toBeFocused()
  await bags.press('ArrowUp')
  await expect(page.getByTestId('bags-value')).toHaveText('1')
})
