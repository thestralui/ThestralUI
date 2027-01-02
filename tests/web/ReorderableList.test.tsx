import { expect, test, type Page } from '@playwright/test'
import { setupPage } from './test-utils'

async function openList(page: Page) {
  await setupPage(page, { type: 'useCase', name: 'ReorderableListCase' })
}

test('the first row follows the RTL document from its first paint', async ({ page }) => {
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const root = document.documentElement
      if (!root) return
      root.dir = 'rtl'
      const handle = document.querySelector('[data-testid="mix-handle-north"]')
      const down = document.querySelector('[data-testid="mix-down-north"]')
      if (!handle || !down) return
      observer.disconnect()
      root.dataset.firstListDirection =
        handle.getBoundingClientRect().left > down.getBoundingClientRect().left
          ? 'rtl'
          : 'ltr'
    })
    observer.observe(document, { childList: true, subtree: true })
    if (document.documentElement) document.documentElement.dir = 'rtl'
  })
  await openList(page)
  await expect(page.locator('html')).toHaveAttribute('data-first-list-direction', 'rtl')
  const down = page.getByTestId('mix-down-north')
  await expect(down).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  const first = await down.boundingBox()
  const middle = await page.getByTestId('mix-down-west').boundingBox()
  expect(first?.x).toBe(middle?.x)
})

test('keyboard pickup can be cancelled or dropped at the end', async ({ page }) => {
  await openList(page)
  const summary = page.getByTestId('mix-summary')
  const move = page.getByTestId('mix-handle-north').getByRole('button')
  await move.press('Enter')
  await expect(move).toHaveAccessibleName(/Cancel move/)
  await page.keyboard.press('Escape')
  await expect(move).toBeFocused()
  await expect(move).toHaveAccessibleName(/Move/)
  await expect(summary).toHaveText('Moves 0 · north, west, east')
  await move.press('Space')
  const end = page.getByTestId('mix-end').getByRole('button')
  await expect(end).toHaveAccessibleName(/Drop here/)
  await end.press('Enter')
  await expect(summary).toHaveText('Moves 1 · west, east, north')
  await expect(page.getByTestId('mix-title-north')).toHaveText('3. Northern Lights')
  await expect(page.getByTestId('mix-down-north')).toHaveCount(0)
  await page.getByTestId('mix-up-north').press('Enter')
  await expect(summary).toHaveText('Moves 2 · west, north, east')
})

test('a real drag moves once and a different list rejects the same track ID', async ({
  page,
}) => {
  await openList(page)
  const handle = page.getByTestId('mix-handle-north')
  const summary = page.getByTestId('mix-summary')
  await expect(handle).toHaveAttribute('draggable', 'true')
  await handle.dragTo(page.getByTestId('queue-handle-track-2'))
  await expect(summary).toHaveText('Moves 0 · north, west, east')
  await expect(page.getByTestId('queue-row-north')).toHaveAttribute('aria-posinset', '1')
  await expect(page.getByTestId('queue-change')).toHaveText('')
  await handle.dragTo(page.getByTestId('mix-handle-east'))
  await expect(summary).toHaveText('Moves 1 · west, east, north')
  await expect(page.getByTestId('mix-row-north')).toHaveAttribute('aria-posinset', '3')
})

test('a jump mounts distant rows and move buttons keep the new position in view', async ({
  page,
}) => {
  await openList(page)
  const distant = page.getByTestId('queue-row-track-51')
  await expect(distant).toHaveCount(0)
  await page.getByTestId('queue-next').click()
  await expect(distant).toBeInViewport()
  await expect(distant).toHaveAttribute('aria-posinset', '51')
  await expect(distant).toHaveAttribute('aria-setsize', '2000')
  await expect(distant).toContainText('٥١')
  await page.getByTestId('queue-down-track-51').click()
  await expect(page.getByTestId('queue-change')).toHaveText('track-51 · 50 to 51')
  await expect(distant).toBeInViewport()
  await expect(distant).toHaveAttribute('aria-posinset', '52')
  await page.getByTestId('queue-previous').click()
  await expect(page.getByTestId('queue-row-track-2')).toBeInViewport()
})
