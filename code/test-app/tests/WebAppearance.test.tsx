import { expect, test, type Locator } from '@playwright/test'
import { PNG } from 'pngjs'
import { setupPage } from './test-utils'

function luminance(rgb: ArrayLike<number>) {
  const [r, g, b] = Array.from(rgb, (channel) => {
    const unit = channel / 255
    return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: number, b: number) {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

async function textColor(element: Locator) {
  return element.evaluate((label) => {
    const context = document.createElement('canvas').getContext('2d')!
    context.fillStyle = getComputedStyle(label).color
    context.fillRect(0, 0, 1, 1)
    return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3))
  })
}

function pixel(image: PNG, x: number, y: number) {
  const i = (image.width * y + x) * 4
  return luminance(image.data.subarray(i, i + 3))
}

test('the Glass filter paints its label above the fill in both states', async ({
  page,
}) => {
  await setupPage(page, { name: 'GlassActionsFixture', type: 'useCase' })
  for (const title of ['All stops', 'Bookmarked']) {
    const label = page.getByText(title, { exact: true })
    const image = PNG.sync.read(await label.screenshot())
    const interior: number[] = []
    for (let y = 1; y < image.height - 1; y++) {
      for (let x = 1; x < image.width - 1; x++) interior.push(pixel(image, x, y))
    }
    expect(contrast(Math.max(...interior), Math.min(...interior))).toBeGreaterThanOrEqual(
      4.5
    )
    await label.click()
    await page.mouse.move(0, 0)
  }
})

test('a hidden card action adds no horizontal scroll and appears on focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await setupPage(page, { name: 'GlassActionsFixture', type: 'useCase' })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  const move = page.getByRole('button', { name: /Move/ })
  await move.focus()
  await expect(move).toBeInViewport()
  const card = (await page.getByText('Central station', { exact: true }).boundingBox())!
  const action = (await move.boundingBox())!
  expect(action.width).toBeGreaterThanOrEqual(24)
  expect(action.height).toBeGreaterThanOrEqual(24)
  expect(action.y + action.height).toBeCloseTo(card.y, 0)
})

test('the prominent Glass focus ring contrasts on both sides over artwork', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const theme of ['light', 'dark'] as const) {
    await setupPage(page, {
      name: 'GlassFixture',
      type: 'useCase',
      theme,
      searchParams: { dir: 'rtl' },
    })
    const button = page.getByRole('button', { name: 'Tinted' })
    await page.keyboard.press('Tab')
    await button.focus()
    await expect(button).toBeFocused()
    const box = (await button.boundingBox())!
    const image = PNG.sync.read(await page.screenshot({ scale: 'css' }))
    const cx = Math.floor(box.x + box.width / 2)
    const cy = Math.floor(box.y + box.height / 2)
    // Include both rounded ends, where the gradient changes under the stroke.
    for (const [x, y, dx, dy] of [
      [cx, Math.round(box.y), 0, -1],
      [cx, Math.round(box.y + box.height) - 1, 0, 1],
      [Math.round(box.x), cy, -1, 0],
      [Math.round(box.x + box.width) - 1, cy, 1, 0],
    ]) {
      const sample = (i: number) => pixel(image, x + dx * i, y + dy * i)
      for (const adjacent of [1, 4]) {
        expect
          .soft(contrast(sample(2), sample(adjacent)), theme)
          .toBeGreaterThanOrEqual(3)
      }
    }
  }
})

for (const theme of ['light', 'dark'] as const) {
  test(`the ${theme} prominent Glass title contrasts with its painted tint`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await setupPage(page, {
      name: 'GlassFixture',
      type: 'useCase',
      theme,
      searchParams: { dir: theme === 'dark' ? 'rtl' : 'ltr' },
    })
    const button = page.getByRole('button', { name: 'Tinted' })
    await button.hover()
    await page.mouse.down()
    try {
      const foreground = await textColor(button.getByText('Tinted'))
      const alpha = await button.evaluate((node) =>
        Number(getComputedStyle(node).opacity)
      )
      const image = PNG.sync.read(await button.screenshot())
      // Check both ends of the gradient under the pressed title.
      for (const y of [10, image.height - 11]) {
        const x = Math.floor(image.width / 2)
        const background = image.data.subarray(4 * (y * image.width + x))
        const ink = foreground.map((c, i) => alpha * c + (1 - alpha) * background[i])
        expect(contrast(luminance(ink), pixel(image, x, y))).toBeGreaterThanOrEqual(4.5)
      }
    } finally {
      await page.mouse.up()
    }
  })
}

for (const theme of ['light', 'dark'] as const) {
  test(`regular Glass retains ${theme} label contrast when tinted`, async ({ page }) => {
    await setupPage(page, { name: 'GlassFixture', type: 'useCase', theme })
    await page.getByRole('button', { name: 'Tinted' }).click()
    const text = page.getByText('Frosted over the backdrop')
    const box = (await text.boundingBox())!
    const foreground = luminance(await textColor(text))
    const image = PNG.sync.read(await page.screenshot())
    for (let x = Math.ceil(box.x); x < box.x + box.width; x += 4) {
      const ground = pixel(image, x, Math.floor(box.y) - 1)
      expect(contrast(foreground, ground)).toBeGreaterThanOrEqual(4.5)
    }
  })
}
