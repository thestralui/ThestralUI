import { fitTabPages } from '@thestralui/ui/components/layout/stack/index'
import { expect, test } from 'vitest'
test('a missing measurement cannot enter the full-width page path', () => {
  const sparse = new Array<number>(4)
  sparse[0] = 288
  sparse[3] = 288
  expect(fitTabPages(300, sparse, 6, 2.625)).toBeUndefined()
})
test('pages stretched from narrower natural widths still land on whole Android pixels', () => {
  const pages = fitTabPages(304, [280, 280, 280, 280], 6, 2.625)
  expect(pages).toHaveLength(4)
  // A 798px viewport advances 783px after the first page. Compare the
  // exact layout values to avoid a second floating-point conversion.
  expect(pages?.map((page) => page.offset)).toEqual([
    0,
    798 / 2.625,
    1581 / 2.625,
    2364 / 2.625,
  ])
})
