import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('mobile opt-ins keep every web control and trigger inside a 160px card', async ({
  page,
}) => {
  await setupPage(page, { name: 'NativeControlCardCase', type: 'useCase' })
  const card = page.getByTestId('control-card')
  await expect(card).toBeVisible()
  await expect(card.getByRole('slider')).toHaveCount(3)
  await expect(card.getByRole('combobox')).toHaveValue('home')
  const bounds = await card.boundingBox()
  expect(bounds?.width).toBe(160)
  for (const id of [
    'action',
    'picker',
    'slider',
    'range',
    'single',
    'multiple',
    'switch',
    'spinner',
    'dialog-trigger',
    'popover-trigger',
  ]) {
    const target = card.getByTestId(id)
    await expect(target).toBeVisible()
    const box = await target.boundingBox()
    expect(box!.x, id).toBeGreaterThanOrEqual(bounds!.x)
    expect(box!.x + box!.width, id).toBeLessThanOrEqual(bounds!.x + bounds!.width)
  }
  const overflow = await card.evaluate((element) => {
    const { left, right } = element.getBoundingClientRect()
    return Array.from(
      element.querySelectorAll('button, [role="slider"], [role="switch"], svg, select')
    )
      .filter((node) => {
        const box = node.getBoundingClientRect()
        return box.width > 0 && (box.left < left || box.right > right)
      })
      .map((node) => node.getAttribute('aria-label') ?? node.textContent)
  })
  expect(overflow).toEqual([])
})
