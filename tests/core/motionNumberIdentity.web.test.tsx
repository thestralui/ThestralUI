import * as motion from '@thestralui/motion'
import { createAnimations, setupMotion } from 'thestralui/animations/motion'
import { renderHook } from '@testing-library/react'
import { expect, test } from 'vitest'

setupMotion(motion)

const driver = createAnimations({})

test('motion styles follow replacement and reordered values and keep stable inputs', () => {
  const view = renderHook(
    ({ reverse, scale }) => {
      const a = driver.useAnimatedNumber(1)
      const b = driver.useAnimatedNumber(2)
      const values = reverse ? [b, a] : [a, b]
      const selected = reverse ? b : a
      const single = driver.useAnimatedNumberStyle(selected, (x) => ({ x: x * scale }))
      const pair = driver.useAnimatedNumbersStyle(values, (x, y) => ({ x, y: y * scale }))
      return { single, pair, a: a.getInstance(), b: b.getInstance() }
    },
    { initialProps: { reverse: false, scale: 1 } }
  )
  const before = view.result.current
  expect(before.single.motionValue).toBe(before.a)
  expect(before.pair.motionValues[0]).toBe(before.a)
  view.rerender({ reverse: false, scale: 2 })
  expect(view.result.current.single).toBe(before.single)
  expect(view.result.current.pair).toBe(before.pair)
  expect(before.single.getStyle(3)).toEqual({ x: 6 })
  expect(before.pair.getStyle(3, 4)).toEqual({ x: 3, y: 8 })

  view.rerender({ reverse: true, scale: 3 })
  const after = view.result.current
  expect(after.single.motionValue).toBe(before.b)
  expect(after.pair.motionValues[0]).toBe(before.b)
  expect(after.pair.motionValues[1]).toBe(before.a)
  expect(after.pair.getStyle(4, 3)).toEqual({ x: 4, y: 9 })
  view.unmount()
})
