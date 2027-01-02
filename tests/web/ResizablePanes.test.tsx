import { expect, test, type Locator, type Page } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 850 })
  await setupPage(page, { type: 'useCase', name: 'ResizablePanesCase' })
})

async function bounds(target: Locator) {
  const frame = await target.boundingBox()
  if (!frame) throw Error('Missing pane bounds')
  return frame
}

async function startDrag(page: Page, handle: Locator) {
  const frame = await bounds(handle)
  const x = frame.x + frame.width / 2
  const y = frame.y + frame.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 80, y, { steps: 8 })
}

test('discrete controls appear on hover or focus and stay available between buttons', async ({
  page,
}) => {
  const handle = page.getByTestId('panes-drawn-handle')
  const more = page.getByTestId('panes-drawn-more')
  const less = page.getByTestId('panes-drawn-less')
  await expect(more).toHaveCount(0)
  await handle.hover()
  await expect(less).toBeVisible()
  await more.hover()
  await expect(more).toBeVisible()
  await page.mouse.move(0, 0)
  await expect(more).toHaveCount(0)
  await handle.focus()
  await expect(less).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(more).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(handle).toHaveAttribute('aria-valuenow', '55')
  await page.getByTestId('panes-system-handle').focus()
  await expect(less).toHaveCount(0)
})

test('keyboard resizing follows the separator orientation and measured limits', async ({
  page,
}) => {
  const root = page.getByTestId('panes-drawn')
  await expect(root).toHaveCSS('display', 'grid')
  const handle = page.getByTestId('panes-drawn-handle')
  const first = page.getByTestId('panes-drawn-first')
  const second = page.getByTestId('panes-drawn-second')
  await expect(handle).toHaveRole('separator')
  await expect(handle).toHaveAccessibleName(/Resize .*Files/)
  await expect(handle).toHaveAttribute('aria-orientation', 'vertical')
  await expect(handle).toHaveAttribute('aria-controls', (await first.getAttribute('id'))!)
  await expect(handle).toHaveAttribute('aria-valuetext', /First pane .*50%/)
  await handle.press('ArrowRight')
  await expect(handle).toHaveAttribute('aria-valuenow', '55')
  await handle.press('Home')
  await expect(handle).toHaveAttribute(
    'aria-valuenow',
    (await handle.getAttribute('aria-valuemin'))!
  )
  expect((await bounds(first)).width).toBeCloseTo(128, 0)
  await handle.press('End')
  await expect(handle).toHaveAttribute(
    'aria-valuenow',
    (await handle.getAttribute('aria-valuemax'))!
  )
  expect((await bounds(second)).width).toBeCloseTo(128, 0)
  await handle.press('Enter')
  await expect(handle).toHaveAttribute('aria-valuenow', '50')
  const vertical = page.getByTestId('panes-vertical-handle')
  await expect(vertical).toHaveAttribute('aria-orientation', 'horizontal')
  await vertical.press('ArrowDown')
  await expect(vertical).toHaveAttribute('aria-valuenow', '55')
  await vertical.press('ArrowUp')
  await expect(vertical).toHaveAttribute('aria-valuenow', '50')
})

test('Escape and lost capture revert a drag while release commits once', async ({
  page,
}) => {
  const handle = page.getByTestId('panes-drawn-handle')
  const state = page.getByTestId('panes-state')
  const splitWidth = (await bounds(page.getByTestId('panes-drawn'))).width - 48
  await expect(state).toHaveText('Files 50% · Resizes 0')
  await startDrag(page, handle)
  await expect(handle).not.toHaveAttribute('aria-valuenow', '50')
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(state).toHaveText('Files 50% · Resizes 0')
  await handle.evaluate((node) => {
    node.addEventListener(
      'gotpointercapture',
      (event) => node.releasePointerCapture((event as PointerEvent).pointerId),
      { once: true }
    )
  })
  await startDrag(page, handle)
  await page.mouse.up()
  await expect(state).toHaveText('Files 50% · Resizes 0')
  await startDrag(page, handle)
  await page.mouse.up()
  const percent = Math.round(50 + (80 * 100) / splitWidth)
  await expect(state).toHaveText(`Files ${percent}% · Resizes 1`)
  expect((await bounds(page.getByTestId('panes-drawn-first'))).width).toBeGreaterThan(
    (await bounds(page.getByTestId('panes-drawn-second'))).width
  )
})

test('stacking preserves the preferred percentage and RTL puts the first pane on the right', async ({
  page,
}) => {
  const first = page.getByTestId('panes-drawn-first')
  const second = page.getByTestId('panes-drawn-second')
  const handle = page.getByTestId('panes-drawn-handle')
  await handle.click()
  await page.getByTestId('panes-drawn-more').click()
  await expect(handle).toHaveAttribute('aria-valuenow', '55')
  await page.setViewportSize({ width: 320, height: 820 })
  await expect(handle).toBeHidden()
  expect((await bounds(second)).y).toBeGreaterThan((await bounds(first)).y)
  await page.setViewportSize({ width: 800, height: 850 })
  await expect(handle).toHaveAttribute('aria-valuenow', '55')
  expect((await bounds(first)).width).toBeGreaterThan((await bounds(second)).width)
  const rtl = page.getByTestId('panes-system-handle')
  await expect(rtl).toHaveAttribute('aria-valuetext', /٥٠/)
  expect((await bounds(page.getByTestId('panes-system-first'))).x).toBeGreaterThan(
    (await bounds(page.getByTestId('panes-system-second'))).x
  )
  await rtl.press('ArrowLeft')
  await expect(rtl).toHaveAttribute('aria-valuenow', '55')
  await page.getByTestId('panes-system-less').click()
  await expect(rtl).toHaveAttribute('aria-valuenow', '50')
})
