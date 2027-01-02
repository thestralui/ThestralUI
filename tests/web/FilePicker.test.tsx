import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('handles nested file drags and same-file keyboard selection', async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'FilePickerCase' })
  const target = page.getByTestId('file-drawn-target')
  const trigger = page.getByTestId('file-drawn')
  const result = page.getByTestId('file-result')
  for (const count of [1, 2]) {
    const chooser = page.waitForEvent('filechooser')
    await trigger.press('Enter')
    await (
      await chooser
    ).setFiles({
      name: 'receipt.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('test'),
    })
    await expect(result).toHaveText('Changes ' + count)
  }
  const transfer = await page.evaluateHandle(() => {
    const dt = new DataTransfer()
    dt.items.add(new File(['a'], 'فاتورة.pdf', { type: 'application/pdf' }))
    return dt
  })
  await target.dispatchEvent('dragenter', { dataTransfer: transfer })
  await expect(target).toHaveCSS('border-top-style', 'solid')
  await trigger.dispatchEvent('dragenter', { dataTransfer: transfer })
  await trigger.dispatchEvent('dragleave', { dataTransfer: transfer })
  await expect(target).toHaveCSS('border-top-style', 'solid')
  await target.dispatchEvent('drop', { dataTransfer: transfer })
  await expect(target).toHaveCSS('border-top-style', 'dashed')
  await expect(result).toHaveText('Changes 3')
  await expect(page.getByText(/فاتورة.pdf/)).toBeVisible()
  const system = page.getByTestId('file-system')
  await expect(system).toHaveAttribute('type', 'file')
  await expect(system).toHaveAccessibleName('Attachments')
  const dialog = page.waitForEvent('filechooser')
  await system.click()
  await (
    await dialog
  ).setFiles({ name: 'sample.txt', mimeType: 'text/plain', buffer: Buffer.from('note') })
  await expect(page.getByText(/sample.txt/)).toBeVisible()
  const ignored = await target.evaluate((node) => {
    const text = new DataTransfer()
    text.setData('text/plain', 'ignore')
    return node.dispatchEvent(
      new DragEvent('drop', { cancelable: true, dataTransfer: text })
    )
  })
  expect(ignored).toBe(true)
  await target.evaluate((node) => {
    const dt = new DataTransfer()
    dt.items.add(new File([''], 'folder'))
    Object.defineProperty(dt.items[0], 'webkitGetAsEntry', {
      value: () => ({ isDirectory: true }),
    })
    node.dispatchEvent(new DragEvent('drop', { cancelable: true, dataTransfer: dt }))
  })
  await expect(page.getByText('Unsupported file type').first()).toBeVisible()
  await expect(result).toHaveText('Changes 3')
})
