import { expect, test, vi } from 'vitest'
import { navigationHintColor } from '../../../packages/platforms/native/src/styling/navigation-color'

// Android processColor supplies signed, packed ARGB values.
vi.mock('react-native', () => ({
  processColor: (color: string) => {
    const palette: Record<string, number> = {
      darkInk: 0xc71c1b1e,
      lightInk: 0xc7faf9fb,
      white: 0xffffffff,
      charcoal: 0xff3d3a41,
      hover: 0xfff0eafa,
      translucent: 0x80ffffff,
    }
    return color in palette ? palette[color] | 0 : null
  },
}))

test('Android search draws opaque joined hints against the selected and hovered fields', () => {
  expect(navigationHintColor('darkInk', 'white')).toBe('rgb(78,77,79)')
  expect(navigationHintColor('darkInk', 'hover')).toBe('rgb(75,72,78)')
  expect(navigationHintColor('lightInk', 'charcoal')).toBe('rgb(208,207,210)')
})

test('the editor retains the original hint when its backdrop cannot be resolved', () => {
  expect(navigationHintColor('darkInk', 'translucent')).toBe('darkInk')
  expect(navigationHintColor('darkInk', 'dynamic')).toBe('darkInk')
  expect(navigationHintColor('platform', 'white')).toBe('platform')
})
