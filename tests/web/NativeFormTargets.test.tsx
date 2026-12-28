import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('the enlarged label activates each compact HTML form control', async ({ page }) => {
  await setupPage(page, { name: 'NativeFormTargetsCase', type: 'useCase' })
  for (const control of [
    page.getByRole('checkbox', { name: 'Include stops' }),
    page.getByRole('radio', { name: 'Walk' }),
    page.getByRole('combobox', { name: 'Destination' }),
  ]) {
    await expect(control).toBeVisible()
    const box = await control.boundingBox()
    if (!box) throw Error('Missing form control frame')
    expect(box.height).toBeLessThan(24)
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2 - 11)
    if (await control.evaluate((node) => node.tagName === 'SELECT')) {
      await expect(control).toBeFocused()
      await page.keyboard.press('Escape')
    } else {
      await expect(control).toBeChecked()
    }
  }
  await expect(page.getByTestId('active-mode')).toHaveText('walk')
})
