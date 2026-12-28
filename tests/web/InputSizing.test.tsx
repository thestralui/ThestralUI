import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('a font swap leaves the intrinsic input width stable without locking stretched fields', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await setupPage(page, { name: 'ControlSizesCase', type: 'useCase' })
  const input = page.getByTestId('sizes-input-default')
  const widths = await input.evaluate(async (node) => {
    await document.fonts.ready
    const width = () => node.getBoundingClientRect().width
    const initial = width()
    node.style.fontFamily = 'monospace'
    return { initial, fallback: width() }
  })
  expect(widths.fallback).toBe(widths.initial)
  // The 14px preset reserves 12em plus 16px of padding and a border per side.
  expect(widths.initial).toBe(202)

  await setupPage(page, { name: 'InputsFixture', type: 'useCase' })
  const title = page.getByRole('textbox', { name: 'Title' })
  for (const width of ['300px', '88px']) {
    await title.evaluate((node, width) => {
      // The theme boundary uses display: contents. Resize the containing stack.
      node.closest('div')!.style.width = width
    }, width)
    await expect(title).toHaveCSS('width', width)
    await expect(page.locator('textarea')).toHaveCSS('width', '240px')
  }
})

test('TextArea fits all requested rows inside its padding and border', async ({
  page,
}) => {
  await setupPage(page, { name: 'InputsFixture', type: 'useCase' })
  const area = page.locator('textarea')
  await expect(area).toHaveAttribute('rows', '3')
  await area.fill('First\nSecond\nThird')
  const size = await area.evaluate((node: HTMLTextAreaElement) => {
    const style = getComputedStyle(node)
    return {
      content:
        node.clientHeight -
        Number.parseFloat(style.paddingTop) -
        Number.parseFloat(style.paddingBottom),
      requested: node.rows * Number.parseFloat(style.lineHeight),
      overflow: node.scrollHeight - node.clientHeight,
    }
  })
  expect(size.content).toBeGreaterThanOrEqual(size.requested)
  expect(size.overflow).toBe(0)
})
