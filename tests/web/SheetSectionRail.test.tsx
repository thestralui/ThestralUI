import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'
import { setupPage } from './test-utils'

test('a section rail keeps its requested width when space permits and caps it in narrow sheets', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await setupPage(page, { name: 'SheetSectionRailFixture', type: 'useCase' })
  const rail = page.locator('[aria-label="Times of day"]')
  const body = page.locator('[aria-label="Schedule"]')
  await expect(rail).toHaveCSS('width', '120px')
  for (const button of await rail.getByRole('button').all()) {
    const lines = await button.evaluate((node) => {
      const range = document.createRange()
      range.selectNodeContents(node.querySelector('span')!)
      return range.getClientRects().length
    })
    expect(lines).toBe(1)
  }

  // Give the two scroll regions a definite, narrower containing block.
  await body.evaluate((node) => {
    node.parentElement!.parentElement!.style.width = '200px'
  })
  await expect(rail).toHaveCSS('width', '90px')
  await expect(body).toHaveCSS('width', '110px')
})

test('the section rail leaves all four sides of the keyboard focus ring visible', async ({
  page,
}) => {
  await setupPage(page, { name: 'SheetSectionRailFixture', type: 'useCase' })
  const button = page.getByRole('button', { name: 'Afternoon' })
  await page.keyboard.press('Tab')
  await button.focus()
  await expect(button).toHaveCSS('outline-width', '2px')
  const color = await button.evaluate((node) => {
    const canvas = document.createElement('canvas').getContext('2d')!
    canvas.fillStyle = getComputedStyle(node).outlineColor
    canvas.fillRect(0, 0, 1, 1)
    const [r, g, b] = canvas.getImageData(0, 0, 1, 1).data
    return `rgb(${r}, ${g}, ${b})`
  })
  const { x, y, width, height } = (await button.boundingBox())!
  const png = PNG.sync.read(await page.screenshot({ scale: 'css' }))
  const sample = (x: number, y: number) => {
    const i = (Math.floor(y) * png.width + Math.floor(x)) * 4
    return `rgb(${png.data[i]}, ${png.data[i + 1]}, ${png.data[i + 2]})`
  }
  expect.soft(sample(x - 1, y + height / 2)).toBe(color)
  expect.soft(sample(x + width + 1, y + height / 2)).toBe(color)
  expect.soft(sample(x + width / 2, y - 1)).toBe(color)
  expect.soft(sample(x + width / 2, y + height + 1)).toBe(color)
})
