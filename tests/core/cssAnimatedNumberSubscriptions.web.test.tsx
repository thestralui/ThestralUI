import { act, render } from '@testing-library/react'
import { memo, useLayoutEffect } from 'react'
import { expect, test } from 'vitest'
import {
  useAnimatedNumber,
  useAnimatedNumberStyle,
  type CSSAnimatedNumber,
} from '../../packages/platforms/web/src/motion/animated-number'

const readStyle = (x: number) => ({ left: x })
const Linked = memo(function Linked({ value }: { value: CSSAnimatedNumber }) {
  const style = useAnimatedNumberStyle(value, readStyle)
  return <span style={style} />
})

test('the parent owns the target and memoized descendants follow its live values', () => {
  let number!: CSSAnimatedNumber
  function Parent({ count }: { count: number }) {
    const value = useAnimatedNumber(0)
    useLayoutEffect(() => {
      number = value
    }, [value])
    const style = useAnimatedNumberStyle(value, readStyle)
    return (
      <div style={style}>
        {Array.from({ length: count }, (_, i) => (
          <Linked key={i} value={value} />
        ))}
      </div>
    )
  }
  const { container, rerender, unmount } = render(<Parent count={2} />)
  const instance = number.getInstance()
  const positions = () =>
    Array.from(
      container.querySelectorAll<HTMLElement>('div, span'),
      (node) => node.style.left
    )
  act(() => number.setValue(12, { type: 'direct' }))
  expect(positions()).toEqual(['12px', '12px', '12px'])
  expect(instance.listeners.size).toBe(2)
  act(() => number.setValue(30, { type: 'timing', duration: 1000 }))
  expect(positions()).toEqual(['30px', '12px', '12px'])
  rerender(<Parent count={1} />)
  expect(instance.listeners.size).toBe(1)
  act(() => number.setValue(7, { type: 'direct' }))
  expect(positions()).toEqual(['7px', '7px'])
  unmount()
  expect(instance.listeners.size).toBe(0)
  expect(instance.styleHost).toBeNull()
})

test('a memoized target and its successor refresh even when the creator has no style', async () => {
  let number!: CSSAnimatedNumber
  function Parent({ first }: { first: boolean }) {
    const value = useAnimatedNumber(0)
    useLayoutEffect(() => {
      number = value
    }, [value])
    return (
      <>
        {first && <Linked key="first" value={value} />}
        <Linked key="second" value={value} />
      </>
    )
  }
  const { container, rerender, unmount } = render(<Parent first />)
  const instance = number.getInstance()
  act(() => number.setValue(8, { type: 'direct' }))
  expect(
    Array.from(container.querySelectorAll('span'), (node) => node.style.left)
  ).toEqual(['8px', '8px'])
  act(() => number.setValue(18, { type: 'timing', duration: 1000 }))
  expect(container.querySelector('span')?.style.left).toBe('18px')
  await act(async () => {
    rerender(<Parent first={false} />)
  })
  expect(container.querySelector('span')?.style.left).toBe('18px')
  expect(instance.listeners.size).toBe(0)
  act(() => number.setValue(10, { type: 'direct' }))
  expect(container.querySelector('span')?.style.left).toBe('10px')
  unmount()
  expect(instance.styleHost).toBeNull()
  expect(instance.listeners.size).toBe(0)
})
