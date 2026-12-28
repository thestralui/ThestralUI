import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('reviews, revises and saves notification preferences', async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'CombinedFormScreen' })
  await page.getByRole('tab', { name: 'Notifications' }).click()
  await page.getByRole('switch', { name: 'Email digest' }).click()
  await page.getByRole('combobox', { name: 'Delivery frequency' }).click()
  await page.getByRole('option', { name: 'Weekly' }).click()
  await page.getByRole('button', { name: 'Review changes' }).click()
  const dialog = page.getByRole('dialog', { name: 'Save notification settings?' })
  await expect(dialog).toContainText('Weekly digest')
  await dialog.getByRole('button', { name: 'Keep editing' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('switch')).toBeChecked()
  await page.getByRole('button', { name: 'Review changes' }).click()
  await dialog.getByRole('button', { name: 'Confirm' }).click()
  await expect(
    page.getByRole('status').filter({ hasText: 'Preferences saved' }).first()
  ).toBeVisible()
  await page.getByRole('tab', { name: 'Account' }).click()
  await page.getByRole('button', { name: 'View saved preferences' }).click()
  await expect(page.getByTestId('saved-preferences-sheet')).toContainText('Weekly digest')
  await page.getByRole('button', { name: 'Close preferences' }).click()
  await expect(page.getByRole('button', { name: 'Close preferences' })).toBeHidden()
})
