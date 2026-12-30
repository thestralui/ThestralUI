import {
  fitItemEdge,
  fitTabPages,
  fitVisibleItems,
} from '@thestralui/ui/components/layout/stack/index'
import { expect, test } from 'vitest'

test('complete Android rows use the measured space above the keyboard', () => {
  for (const [viewport, natural, expectedCount] of [
    [1028 / 2.625, 87, 4],
    [417 / 2, 87, 2],
    [1175 / 2, 87, 6],
    [996 / 2.625, 160, 2],
  ]) {
    const gap = natural === 160 ? 16 : 0
    const { count, extra } = fitVisibleItems(viewport, natural, gap)
    expect(count).toBe(expectedCount)
    expect(extra).toBeGreaterThanOrEqual(0)
    expect((natural + extra) * count + gap * (count - 1)).toBeCloseTo(viewport)
  }
})

test('variable tabs share surplus width only after measuring the first overflow', () => {
  const sizes = [49, 68, 74, 70]
  expect(fitVisibleItems(296, [...sizes, undefined], 4)).toEqual({ count: 0, extra: 0 })
  const layout = fitVisibleItems(296, [...sizes, 68, undefined], 4)
  expect(layout).toEqual({ count: 4, extra: 5.75 })
  expect(fitVisibleItems(296, sizes, 4)).toEqual({ count: 4, extra: 0 })
  expect(fitVisibleItems(296, [146, 146, 80], 4)).toEqual({ count: 2, extra: 0 })
  expect(fitVisibleItems(296, [146, 147, 80], 4)).toEqual({ count: 1, extra: 150 })
})

test('Android focus at either end fits complete action labels at fractional density', () => {
  const width = 1080 / 2.625
  const sizes = [304, 340, 395, 615, 607].map((px) => px / 2.625)
  const initial = sizes.slice()
  const leading = fitItemEdge(width, sizes, 4, 'start')
  expect(leading).toBeGreaterThan(0)
  expect(sizes[0] + sizes[1] + sizes[2] + 8 + leading).toBeCloseTo(width - 2)
  const english = [79, 56, 69, 112, 132]
  expect(fitItemEdge(411, english, 4, 'end')).toBe(28)
  expect(fitItemEdge(width, sizes, 4, 'end')).toBeCloseTo(width - sizes[4] - 2)
  expect(sizes).toEqual(initial)
})

test('edge fitting waits for the entire row and leaves a clear gap alone', () => {
  for (const edge of ['start', 'end'] as const) {
    for (const sizes of [
      [48, 48],
      [48, undefined, 48],
      [48, 48, NaN],
      [300, 300],
    ]) {
      expect(fitItemEdge(120, sizes, 8, edge)).toBe(0)
    }
    expect(fitItemEdge(110, [48, 48, 48], 8, edge)).toBe(0)
    expect(fitItemEdge(112, [48, 48, 48], 8, edge)).toBe(0)
    expect(fitItemEdge(113, [48, 48, 48], 8, edge)).toBe(5)
  }
})

test('zero, oversized and unmeasured cells never cause negative or infinite spacing', () => {
  for (const size of [0, -1, Number.NaN, Infinity, 51, [51], [0], [undefined]]) {
    expect(fitVisibleItems(50, size)).toEqual({ count: 0, extra: 0 })
  }
  expect(fitVisibleItems(0, 48)).toEqual({ count: 0, extra: 0 })
  expect(fitVisibleItems(100, 48, -1)).toEqual({ count: 0, extra: 0 })
})

test.each([
  [1080 / 2.625, [183, 81, 120, 205, 181, 144]],
  [909, [251, 187, 140, 311, 236, 166]],
  [380, [372, 372, 372, 372, 372, 372]],
  [1010, [236, 97, 151, 267, 234, 104]],
] as const)(
  'measured tab groups at %d dp keep full labels on every selection',
  (width, sizes) => {
    const gap = 4
    const pages = fitTabPages(width, sizes, gap)!
    expect(pages).toHaveLength(sizes.length)
    for (const [index, selected] of pages.entries()) {
      let x = 2 * gap - selected.offset
      for (const [i, cell] of pages.entries()) {
        expect(cell.width).toBeGreaterThanOrEqual(sizes[i] - 0.001)
        const end = x + cell.width
        const whole = x >= -0.001 && end <= width + 0.001
        if (i === index) expect(whole).toBe(true)
        expect(whole || end <= 0.001 || x >= width - 0.001).toBe(true)
        x = end + gap
      }
    }
  }
)

test('last groups retain fitting neighbours and unmeasured strips keep natural sizes', () => {
  const pages = fitTabPages(300, [96, 96, 92, 92], 4)!
  expect(pages[3].width).toBeLessThan(110)
  for (const sizes of [[42, 54], [150, 160, undefined], [Infinity], [0], [300]]) {
    expect(fitTabPages(300, sizes, 4)).toBeUndefined()
  }
})

test('fractional Android separators keep adjacent full-page tabs outside the visible pixels', () => {
  const density = 2.625
  const viewport = 1080 / density
  const gap = 4
  const widths = Array.from({ length: 6 }, () => viewport - 2 * gap)
  const pages = fitTabPages(viewport, widths, gap, density)!
  const starts = [2 * gap]
  for (const [i, page] of pages.entries()) {
    expect(page.width).toBe(widths[i])
    starts.push(starts[i] + page.width + (page.gapAfter ?? gap))
  }
  expect(pages[1].offset).toBe(viewport)
  for (const [i, page] of pages.entries()) {
    // Android rounds the child frame and the scroll command separately.
    // Cover inward rounding at either physical edge of a mirrored strip.
    const start = page.offset * density
    const end = start + 1080
    if (i > 0) {
      const previous = (starts[i - 1] + widths[i - 1]) * density
      expect(Math.ceil(previous - 1e-6)).toBeLessThanOrEqual(Math.floor(start + 1e-6))
    }
    if (i + 1 < pages.length) {
      const next = starts[i + 1] * density
      expect(Math.floor(next + 1e-6)).toBeGreaterThanOrEqual(Math.ceil(end - 1e-6))
    }
  }
  for (const ratio of [undefined, 0, 2, Infinity]) {
    expect(fitTabPages(viewport, widths, gap, ratio)).toEqual(
      fitTabPages(viewport, widths, gap)
    )
  }
  const mixed = [96, 96, 92, 92]
  expect(fitTabPages(300, mixed, gap, density)).toEqual(fitTabPages(300, mixed, gap))
})

test('an exactly fitting row of decimal measurements needs no second tab page', () => {
  expect(fitTabPages(0.3, [0.1, 0.2], 0)).toBeUndefined()
  expect(fitTabPages(0.299, [0.1, 0.2], 0)).toHaveLength(2)
})

test('both repeated and individually measured decimal sizes fit at the boundary', () => {
  expect(fitVisibleItems(0.3, 0.1)).toEqual({ count: 3, extra: 0 })
  expect(fitVisibleItems(0.3, [0.1, 0.1, 0.1, 0.1])).toEqual({ count: 3, extra: 0 })
  expect(fitVisibleItems(0.299, 0.1).count).toBe(2)
})

test('a rejected negative gap cannot add space to a measured edge', () => {
  expect(fitItemEdge(320, [100, 101], -4, 'start')).toBe(0)
})

test('long rows keep the last whole cell without accepting a real shortfall', () => {
  const sizes = Array<number>(12).fill(37.1)
  expect(fitVisibleItems(445.2, sizes)).toEqual({ count: 12, extra: 0 })
  expect(fitVisibleItems(445.19999, sizes).count).toBe(11)
})

test('long fractional tab rows only paginate at a real overflow', () => {
  const sizes = Array<number>(12).fill(37.1)
  expect(fitTabPages(445.2, sizes, 0)).toBeUndefined()
  expect(fitTabPages(445.19999, sizes, 0)).toHaveLength(12)
})
