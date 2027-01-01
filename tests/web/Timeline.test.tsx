import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('reads events in order and retries with the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await setupPage(page, { type: 'useCase', name: 'TimelineCase' })
  const rows = page.getByRole('list', { name: 'Updates' }).getByRole('listitem')
  await expect(rows.first()).toContainText('Review complete')
  await expect(rows.last()).toContainText('Published')
  await expect(page.getByTestId('history-record')).toContainText('٢٠٢٦')
  await page.getByRole('button', { name: 'Try again' }).press('Enter')
  await expect(page.getByText('No replies')).toBeVisible()
})
