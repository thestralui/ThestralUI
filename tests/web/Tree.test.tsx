import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'TreeCase' })
})

test('keeps one tab stop and restores selected descendants after a collapse', async ({
  page,
}) => {
  const tree = page.getByRole('tree', { name: 'Folders' })
  const inbox = tree.getByRole('treeitem', { name: 'Inbox' })
  const drafts = tree.getByRole('treeitem', { name: 'Drafts' })
  const receipts = tree.getByRole('treeitem', { name: 'Receipts' })
  await expect(tree).toHaveAttribute('aria-multiselectable', 'true')
  await expect(inbox).toHaveAttribute('aria-expanded', 'false')
  const disclosure = page.getByTestId('folders-toggle-inbox')
  await expect(disclosure.getByTestId('symbol-right')).toBeVisible()
  await inbox.press('ArrowRight')
  await expect(disclosure.getByTestId('symbol-down')).toBeVisible()
  await expect(drafts).toHaveAttribute('aria-level', '2')
  await expect(drafts).toHaveAttribute('aria-setsize', '3')
  await expect(receipts).toHaveAttribute('aria-posinset', '3')
  await inbox.press('ArrowRight')
  await expect(drafts).toBeFocused()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowDown')
  await expect(receipts).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowLeft')
  await expect(inbox).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(drafts).toHaveCount(0)
  await expect(inbox).toHaveAttribute('aria-selected', 'false')
  await expect(page.getByTestId('tree-selection')).toHaveText('Selected drafts, receipts')
  await page.keyboard.press('ArrowRight')
  await expect(drafts).toHaveAttribute('aria-selected', 'true')
  await expect(receipts).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('a')
  await expect(tree.getByRole('treeitem', { name: 'Archive' })).toBeFocused()
  await expect(tree.locator('[role="treeitem"][tabindex="0"]')).toHaveCount(1)
})

test('mirrors branch keys and retries one system branch at narrow widths', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.getByTestId('tree-look').click()
  await page.getByTestId('tree-direction').click()
  const shared = page.getByRole('treeitem', { name: 'Shared' })
  await shared.press('ArrowLeft')
  await expect(shared).toHaveAttribute('aria-expanded', 'true')
  await page.getByTestId('folders-retry-shared').click()
  const team = page.getByRole('treeitem', { name: 'Team' })
  await expect(team).toBeVisible()
  await shared.press('ArrowLeft')
  await expect(team).toBeFocused()
  await team.press('ArrowRight')
  await expect(shared).toBeFocused()
})
