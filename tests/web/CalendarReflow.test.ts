import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const palette: typeof import('./ControlPaletteBrowser')
const load = browserCase('./ControlPaletteBrowser.tsx', 'palette')

test('at 150% text a 360px page fits all seven day columns without scrolling', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 720 })
  await load(page)
  await page.evaluate(() => palette.render('light', true))
  const days = page.locator('.days')
  await expect(days.locator('button')).toHaveCount(30)
  const geometry = await days.evaluate((grid) => {
    const { left, right } = grid.getBoundingClientRect()
    const cells = [...grid.querySelectorAll('button')]
    return {
      overflow: grid.scrollWidth - grid.clientWidth,
      visible: cells.every((cell) => {
        const rect = cell.getBoundingClientRect()
        return (
          rect.left >= left && rect.right <= right && cell.scrollWidth <= cell.clientWidth
        )
      }),
      columns: new Set(cells.map((cell) => cell.getBoundingClientRect().left)).size,
    }
  })
  expect(geometry).toEqual({ overflow: 0, visible: true, columns: 7 })
})
