import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('ControlInput leaves the web checkbox as the sole control when measurement is disabled', async ({
  page,
}) => {
  await setupPage(page, { name: 'CoreInputFixture', type: 'useCase' })
  const group = page.getByRole('group', { name: 'Notification controls' })
  const checkbox = group.getByRole('checkbox', { name: 'Notifications' })
  await expect(checkbox).toBeVisible()
  await expect(checkbox).not.toBeChecked()
  await checkbox.check()
  await expect(checkbox).toBeChecked()
  await expect(group.locator(':scope > :not(label)')).toHaveCount(1)
})
