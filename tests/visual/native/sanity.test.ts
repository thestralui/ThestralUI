import { expect, test } from 'bun:test'
import { PNG } from 'pngjs'
import { measureDifference, summarizeDifferences } from './sanity'

function tile(width: number, height: number) {
  const image = new PNG({ width, height })
  image.data.fill(0)
  return image
}

test('native sanity reports exact changes separately from RGBA tolerance', () => {
  const a = tile(10, 10)
  const b = tile(10, 10)
  b.data[0] = 8
  b.data[7] = 9
  expect(measureDifference(a, b)).toEqual({
    total: 100,
    changed: 1,
    percent: 1,
    exactChanged: 2,
    exactPercent: 2,
  })
})

test('native sanity samples both axes by pixel center and excludes both masks', () => {
  const a = tile(3, 3)
  const b = tile(2, 2)
  // Four reference pixels sample the bottom-right Android pixel.
  b.data[12] = 255
  expect(measureDifference(a, b).changed).toBe(4)
  const skip = { x: 1, y: 1, width: 1, height: 1, reason: 'Test marker' }
  expect(measureDifference(a, b, [skip], [skip])).toMatchObject({ total: 5, changed: 0 })
  expect(() => measureDifference(a, b, [], [{ ...skip, reason: '' }])).toThrow('mask')
  expect(() =>
    measureDifference(a, b, [{ ...skip, x: 0, y: 0, width: 3, height: 3 }])
  ).toThrow('no unmasked pixels')
})

test('native sanity flags either scheme below 1% even when the mean exceeds 1%', () => {
  const a = tile(10, 10)
  const b = tile(10, 10)
  const zero = measureDifference(a, b)
  b.data[0] = 255
  const one = measureDifference(a, b)
  b.data.fill(255, 0, 12)
  const three = measureDifference(a, b)
  const light = { compat: three, android: zero }
  const result = summarizeDifferences(light, { compat: zero, android: one })
  expect(result.belowOnePercent).toBe(true)
  expect(result.average.compat.percent).toBe(1.5)
  expect(result.average.android.percent).toBe(0.5)
  expect(
    summarizeDifferences(light, { compat: one, android: zero }).belowOnePercent
  ).toBe(false)
})
