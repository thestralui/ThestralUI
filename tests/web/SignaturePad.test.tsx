import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'SignaturePadCase' })
})

test('captures one physical stroke per pen or mouse release and undoes to empty', async ({
  page,
  browserName,
  context,
}) => {
  const pad = page.getByTestId('sign-drawn-surface')
  await expect(pad).toHaveCSS('touch-action', 'none')
  const box = await pad.boundingBox()
  if (!box) throw new Error('No signing area')
  const group = (await page.getByTestId('sign-drawn').boundingBox())!
  expect(box.x).toBeCloseTo(group.x, 0)
  expect(box.width).toBeCloseTo(group.width, 0)
  expect(box.width).toBeCloseTo(2 * box.height, 0)
  await page.mouse.move(box.x + 12, box.y + 18)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2, box.y + 5, { steps: 5 })
  await page.mouse.move(box.x + box.width + 12, box.y + box.height - 4, { steps: 8 })
  await page.mouse.up()
  await expect(page.getByTestId('sign-edits')).toHaveText('Changes 1')
  const count = page.getByTestId('sign-drawn-count')
  await expect(count).toHaveText('Strokes: 1')
  await expect(count).toHaveCSS('position', 'absolute')
  await expect(count).toHaveCSS('width', '1px')
  await expect(count).toHaveAttribute('aria-live', 'polite')
  await expect(pad.locator('path')).toHaveCount(1)
  await expect(pad.locator('path')).toHaveAttribute('d', /1000 /)
  await pad.click()
  await expect(pad.locator('circle')).toHaveCount(1)
  for (const n of [1, 0]) {
    await page.getByTestId('sign-drawn-undo').click()
    await expect(page.getByTestId('sign-drawn-count')).toHaveText('Strokes: ' + n)
  }
  await expect(page.getByTestId('sign-result')).toHaveText('Empty')
  const system = page.getByTestId('sign-system-surface')
  await system.scrollIntoViewIfNeeded()
  const bounds = await system.boundingBox()
  if (!bounds) throw new Error('Missing witness area')
  if (browserName === 'chromium') {
    const session = await context.newCDPSession(page)
    const point = { x: bounds.x + 12, y: bounds.y + 12 }
    await session.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      button: 'left',
      buttons: 1,
      pointerType: 'pen',
      clickCount: 1,
      ...point,
    })
    await session.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      button: 'left',
      pointerType: 'pen',
      clickCount: 1,
      ...point,
    })
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true })
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [point],
    })
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await session.detach()
  } else {
    await system.click({ position: { x: 20, y: 20 } })
    await system.click({ position: { x: 80, y: 20 } })
  }
  await expect(page.getByTestId('sign-system-count')).toHaveText('Strokes: 2')
})

test('the method and action labels grow with the text size', async ({ page }) => {
  const labels = page.getByTestId('sign-drawn').getByText(/^(Draw|Undo last stroke)$/)
  await expect(labels).toHaveCount(2)
  const sizes = () =>
    labels.evaluateAll((nodes) =>
      nodes.map((node) => parseFloat(getComputedStyle(node).fontSize))
    )
  const initial = await sizes()
  await page.addStyleTag({ content: 'html { font-size: 200% }' })
  const large = await sizes()
  for (const [index, size] of initial.entries())
    expect(large[index]).toBeGreaterThan(size * 1.8)
})

for (const effect of ['CSS zoom', 'a transform']) {
  test(effect + ' keeps the ink under the pointer', async ({ page }) => {
    await page.setViewportSize({ width: 780, height: 1200 })
    const pad = page.getByTestId('sign-drawn-surface')
    if (effect === 'CSS zoom') {
      await page.addStyleTag({ content: 'html { font-size: 200% } body { zoom: 2 }' })
    } else {
      await pad.evaluate((node) => {
        node.style.transformOrigin = 'top left'
        node.style.transform = 'scale(1.5)'
      })
    }
    await pad.scrollIntoViewIfNeeded()
    const box = await pad.boundingBox()
    if (!box) throw Error('No signing area')
    await page.mouse.click(box.x + box.width * 0.75, box.y + box.height * 0.5)
    const dot = pad.locator('circle')
    await expect(dot).toHaveCount(1)
    expect(Number(await dot.getAttribute('cx'))).toBeCloseTo(750, -1)
    expect(Number(await dot.getAttribute('cy'))).toBeCloseTo(250, -1)
  })
}

test('lost capture discards the preview and leaves the page scrollable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 490 })
  const pad = page.getByTestId('sign-drawn-surface')
  const box = await pad.boundingBox()
  if (!box) throw new Error('Missing signature area')
  await pad.evaluate((node) =>
    node.addEventListener(
      'gotpointercapture',
      (event) => node.releasePointerCapture((event as PointerEvent).pointerId),
      { once: true }
    )
  )
  await page.mouse.move(box.x + 20, box.y + 30)
  await page.mouse.down()
  await page.mouse.move(box.x + 120, box.y + 60, { steps: 6 })
  await page.mouse.up()
  await expect(page.getByTestId('sign-edits')).toHaveText('Changes 0')
  await expect(pad.locator('path')).toHaveCount(0)
  await page.mouse.move(8, 250)
  await page.mouse.wheel(0, 500)
  await expect(page.getByTestId('sign-copy-surface')).toBeInViewport()
})

test('a keyboard user can type a name and decide whether to discard it', async ({
  page,
}) => {
  await page.getByTestId('sign-drawn-type').press('Enter')
  await page.keyboard.press('Tab')
  const input = page.getByRole('textbox', { name: 'Type your name' })
  await expect(input).toBeFocused()
  await page.keyboard.type('Alex Chen')
  await expect(page.getByTestId('sign-result')).toHaveText('Alex Chen')
  await page.getByTestId('sign-drawn-draw').press('Space')
  await page.getByTestId('sign-drawn-cancel').press('Enter')
  await expect(input).toHaveValue('Alex Chen')
  await page.getByTestId('sign-drawn-draw').press('Enter')
  await page.getByTestId('sign-drawn-discard').press('Enter')
  await expect(input).toHaveCount(0)
  await expect(page.getByTestId('sign-result')).toHaveText('Empty')
})
