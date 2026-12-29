import { expect, test } from 'vitest'
import { hsla, parseToHsla } from '../hsla'

test('v5 palette preserves alpha precision for CSS functions and hexadecimal colors', () => {
  expect(parseToHsla('rgba(255,0,0,0.33)')).toEqual([0, 1, 0.5, 0.33])
  expect(parseToHsla('#00ff0080')).toEqual([120, 1, 0.5, 128 / 255])
  expect(parseToHsla('hsla(240, 100%, 50%, 0.175)')).toEqual([240, 1, 0.5, 0.175])
  expect(hsla(...parseToHsla('hsla(270, 18%, 10%, 0.382)'))).toBe(
    'hsla(273, 18%, 10%, 0.382)'
  )
  expect(parseToHsla('transparent')).toEqual([0, 0, 0, 0])
  expect(parseToHsla('white')).toEqual([0, 0, 1, 1])
  expect(() => parseToHsla('no-such-color')).toThrow()
})

test('v5 hue wraps and saturation, lightness and alpha use the original rounding', () => {
  expect(hsla(370, 0.204, 0.606, 0.2126)).toBe('hsla(10, 20%, 61%, 0.213)')
  expect(hsla(50.4994, 0.1234, 0.7455, 0.5555)).toBe('hsla(50, 12%, 75%, 0.555)')
  expect(hsla(-3, -0.4, 1.1, 1.2)).toBe('hsla(-3, 0%, 100%, 1)')
})
