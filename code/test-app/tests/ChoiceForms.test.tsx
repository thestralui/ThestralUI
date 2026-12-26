import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('validation anchors line up with the visible checkbox and switch', async ({
  page,
}) => {
  await setupPage(page, { name: 'KeyboardContractsCase', type: 'useCase' })
  const form = page.locator('form')
  for (const role of ['checkbox', 'switch'] as const) {
    const control = form.getByRole(role)
    await expect(control).toBeVisible()
    const box = await control.boundingBox()
    const proxy = control.locator('xpath=following-sibling::input[1]')
    await expect.poll(() => proxy.boundingBox()).toEqual(box)
  }
})
