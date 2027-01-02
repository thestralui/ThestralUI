import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'ComboboxCase' })
})

test('distinguishes duplicate labels, preserves composition and dismisses without selection', async ({
  page,
}) => {
  await expect(
    page.getByTestId('reviewers-remove-d').getByTestId('symbol-close')
  ).toBeVisible()
  const owner = page.getByTestId('owner')
  await owner.click()
  await expect(page.getByRole('option', { name: 'Alex' })).toHaveCount(2)
  const surface = page
    .locator('[data-placement][data-strategy]')
    .filter({ has: page.getByRole('listbox') })
  const bounds = await owner.boundingBox()
  await expect
    .poll(async () => {
      const box = await surface.boundingBox()
      return (
        box && Math.abs(box.x - bounds!.x) < 1 && Math.abs(box.width - bounds!.width) < 1
      )
    })
    .toBe(true)
  await expect(page.getByTestId('alex-design')).toHaveCSS('border-top-width', '0px')
  await owner.dispatchEvent('compositionstart')
  await owner.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  await expect(page.getByTestId('owner-value')).toHaveText('Owner ID')
  await owner.dispatchEvent('compositionend')
  await owner.fill('research')
  await owner.press('Enter')
  await expect(owner).toHaveValue('Alex')
  await expect(page.getByTestId('owner-clear').getByTestId('symbol-close')).toBeVisible()
  await expect(page.getByTestId('owner-value')).toHaveText('Owner ID b')
  await owner.press('ArrowDown')
  await owner.press('Escape')
  await expect(owner).toHaveAttribute('aria-expanded', 'false')
  await expect(owner).toBeFocused()
})

test('keeps the active virtual result mounted while the editor has focus', async ({
  page,
}) => {
  const editor = page.getByTestId('directory')
  await editor.click()
  await editor.press('End')
  const last = page.getByRole('option', { name: 'Person 9999' })
  await expect(last).toBeInViewport()
  await expect(editor).toHaveAttribute(
    'aria-activedescendant',
    (await last.getAttribute('id'))!
  )
  await expect(editor).toBeFocused()
  await editor.press('Escape')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await editor.press('ArrowDown')
  await expect(last).toBeInViewport()
  await editor.press('Enter')
  await expect(editor).toHaveValue('Person 9999')
})

test('the remote owner discards late results and keeps selected labels', async ({
  page,
}) => {
  const remote = page.getByTestId('remote')
  await remote.fill('a')
  await remote.fill('ab')
  await expect(page.getByRole('option', { name: 'Found ab' })).toBeVisible()
  await page.waitForTimeout(350)
  await expect(page.getByRole('option')).toHaveCount(1)
  await remote.press('Enter')
  await expect(remote).toHaveValue('Found ab')
})
