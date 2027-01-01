import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'CommandPaletteCase' })
})

test('opens by shortcut and repeats a keyboard command after returning focus', async ({
  page,
}) => {
  const actions = page.getByTestId('actions')
  await actions.focus()
  for (let i = 1; i <= 2; i++) {
    await page.keyboard.press('ControlOrMeta+k')
    const query = page.getByRole('combobox')
    await expect(query).toBeFocused()
    await expect(query).toHaveValue('')
    await expect(query).toHaveAttribute('placeholder', 'Search')
    const glass = await page.getByTestId('search-magnifier').boundingBox()
    const box = await query.boundingBox()
    expect(glass!.x - box!.x).toBeGreaterThanOrEqual(8)
    await expect(page.getByText('Project', { exact: true })).toBeVisible()
    await expect(page.getByText('Appearance', { exact: true })).toBeVisible()
    await expect(page.getByTestId('new-task')).toContainText('1 ↵')
    await query.fill(i === 1 ? 'add' : '1')
    await query.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
    await expect(page.getByRole('dialog')).toBeVisible()
    await query.press('Enter')
    await expect(actions).toBeFocused()
    await expect(page.getByTestId('task-count')).toHaveText('Tasks ' + i)
  }
})

test('respects a higher modal and consumes one Escape per layer', async ({ page }) => {
  await page.getByRole('button', { name: 'Help' }).click()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(page.getByRole('combobox')).toHaveCount(0)
  await page.getByRole('button', { name: 'Done' }).click()
  await page.getByTestId('switch-look').click()
  await page.getByTestId('quick').click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('quick')).toBeFocused()
})

test('carries the reading direction into the portalled palette', async ({ page }) => {
  await page.getByTestId('palette-direction').click()
  await page.getByTestId('actions').click()
  await expect(page.getByRole('dialog')).toHaveCSS('direction', 'rtl')
  await expect(page.getByPlaceholder('ابحث عن إجراء')).toBeVisible()
  const glass = await page.getByTestId('search-magnifier').boundingBox()
  const box = await page.getByRole('combobox').boundingBox()
  expect(box!.x + box!.width - glass!.x - glass!.width).toBeGreaterThanOrEqual(8)
  await expect(page.getByText('المشروع', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'إغلاق' })).toBeVisible()
  await page.getByRole('option', { name: 'مهمة جديدة' }).click()
  await expect(page.getByTestId('task-count')).toHaveText('Tasks 1')
})
