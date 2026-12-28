import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('actions and every line of text fit an 80px container', async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'NarrowControlLabels' })
  const controls = page.getByTestId('narrow-controls')
  await expect(controls).toHaveCSS('width', '80px')
  await expect(controls.getByTestId('track')).toHaveCSS('width', '80px')
  for (const id of [
    'localized',
    'glass',
    'disclosure',
    'disclosure-plain',
    'heading',
    'footer',
    'tabs',
    'actions',
  ]) {
    const target = controls.getByTestId(id)
    await expect(target).toBeVisible()
    const overflow = await target.evaluate((node) => {
      const parent = node.getBoundingClientRect()
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
      const range = document.createRange()
      const boxes = [
        parent,
        ...Array.from(node.querySelectorAll('button, [role=tab]'), (item) =>
          item.getBoundingClientRect()
        ),
      ]
      while (walker.nextNode()) {
        range.selectNodeContents(walker.currentNode)
        boxes.push(...range.getClientRects())
      }
      const card = node.closest('[data-testid=narrow-controls]')!.getBoundingClientRect()
      return {
        lines: boxes.length,
        excess: Math.max(
          ...boxes.map((box) =>
            Math.max(
              Math.max(parent.left, card.left) - box.left,
              box.right - Math.min(parent.right, card.right),
              parent.top - box.top,
              box.bottom - parent.bottom
            )
          )
        ),
      }
    })
    expect.soft(overflow.lines, id).toBeGreaterThan(1)
    expect.soft(overflow.excess, id).toBeLessThanOrEqual(1)
  }
})

test('tabs wrap at the available width and return to one row without losing selection', async ({
  page,
}) => {
  await setupPage(page, { type: 'useCase', name: 'NarrowControlLabels' })
  const controls = page.getByTestId('narrow-controls')
  const tabs = controls.getByTestId('tabs')
  const actions = tabs.getByRole('tab')
  await expect(actions).toHaveCount(2)
  await actions.last().click()
  for (const [width, expectedRows] of [
    [80, 2],
    [320, 1],
    [80, 2],
  ] as const) {
    await controls.evaluate((node, width) => {
      node.style.width = width + 'px'
    }, width)
    await expect(tabs).toHaveCSS('width', width + 'px')
    const boxes = await actions.evaluateAll((nodes) =>
      nodes.map((node) => {
        const rect = node.getBoundingClientRect()
        const row = node.closest('[role=tablist]')!.getBoundingClientRect()
        return { top: rect.top, offset: rect.left - row.left, end: rect.right - row.left }
      })
    )
    expect(new Set(boxes.map((box) => box.top)).size).toBe(expectedRows)
    for (const box of boxes) {
      expect(box.offset).toBeGreaterThanOrEqual(0)
      expect(box.end).toBeLessThanOrEqual(width + 1)
    }
    await expect(actions.last()).toHaveAttribute('aria-selected', 'true')
  }
})
