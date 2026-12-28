import { expect, test } from '@playwright/test'
import { mountCase } from './mount-case'

test.beforeEach(async ({ page }) => {
  await mountCase(page, 'RtlKeyboardCase', 'ar')
})

for (const group of ['RovingFocus', 'Tabs', 'ToggleGroup', 'RadioGroup']) {
  test(`${group} uses reversed horizontal arrows`, async ({ page }) => {
    const first = page.getByTestId(`${group}-first`)
    const middle = page.getByTestId(`${group}-middle`)
    await middle.focus()
    await page.keyboard.press('ArrowRight')
    await expect(first, 'RTL ArrowRight focuses the preceding roving item').toBeFocused()
    if (group === 'Tabs') await expect(first).toHaveAttribute('aria-selected', 'true')
    if (group === 'RadioGroup') await expect(first).toBeChecked()

    await page.keyboard.press('ArrowLeft')
    await expect(middle).toBeFocused()
    if (group === 'Tabs') await expect(middle).toHaveAttribute('aria-selected', 'true')
    if (group === 'RadioGroup') await expect(middle).toBeChecked()
  })
}

test('Slider decreases with ArrowRight and increases with ArrowLeft', async ({
  page,
}) => {
  const thumb = page.getByRole('slider', { name: 'Volume' })
  await expect(thumb).toHaveAttribute('aria-valuenow', '50')
  await thumb.press('ArrowRight')
  await expect(thumb).toHaveAttribute('aria-valuenow', '45')
  await thumb.press('ArrowLeft')
  await expect(thumb).toHaveAttribute('aria-valuenow', '50')
})

test('Menu opens a submenu with ArrowLeft and returns focus with ArrowRight', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Actions' }).press('Enter')
  const trigger = page.getByRole('menuitem', { name: 'More' })
  const item = page.getByRole('menuitem', { name: 'Copy' })
  await expect(trigger).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(item).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(item).toBeHidden()
  await expect(trigger).toBeFocused()
})
