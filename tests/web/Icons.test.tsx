import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('Icons preserve the drawing, size and stroke of every named glyph', async ({
  page,
}) => {
  await setupPage(page, { name: 'IconsFixture', type: 'useCase' })
  const icons = page.locator('[data-testid="icon-gallery"] svg')
  await expect(icons).toHaveCount(121)
  const report = await icons.evaluateAll((elements) =>
    elements.map((svg) => ({
      width: svg.getAttribute('width'),
      height: svg.getAttribute('height'),
      viewBox: svg.getAttribute('viewBox'),
      stroke: svg.getAttribute('stroke'),
      weight: svg.getAttribute('stroke-width'),
      shapes: svg.querySelectorAll('circle, path, line, rect').length,
    }))
  )
  for (const { shapes, ...attributes } of report) {
    expect(attributes).toEqual({
      width: '31',
      height: '31',
      viewBox: '0 0 24 24',
      stroke: '#2468ac',
      weight: '1.5',
    })
    expect(shapes).toBeGreaterThan(0)
  }
  expect(report.reduce((total, icon) => total + icon.shapes, 0)).toBe(363)
})
