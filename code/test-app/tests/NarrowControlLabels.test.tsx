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
