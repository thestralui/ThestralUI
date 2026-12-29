import { renderHook } from '@testing-library/react'
import { useLayoutEffect } from 'react'
import { expect, expectTypeOf, test, vi } from 'vitest'
import {
  usePressEvents,
  type PressResponderConfig,
} from '../../packages/platforms/web/src/input/pressable-hook/index'

test('press configuration types the contact, click and activation callbacks', () => {
  expectTypeOf<PressResponderConfig>().not.toBeAny()
  expectTypeOf<NonNullable<PressResponderConfig['onPressChange']>>().toEqualTypeOf<
    (pressed: boolean) => void
  >()
  type Click = Parameters<NonNullable<PressResponderConfig['onPress']>>[0]
  expectTypeOf<Click>().toExtend<React.SyntheticEvent<HTMLElement>>()
  expectTypeOf<Click['nativeEvent']>().toEqualTypeOf<MouseEvent | KeyboardEvent>()
  type Move = Parameters<NonNullable<PressResponderConfig['onPressMove']>>[0]
  expectTypeOf<Move['nativeEvent']['pageX']>().toEqualTypeOf<number>()
  expectTypeOf<Move>().toExtend<
    Pick<
      React.SyntheticEvent,
      | 'persist'
      | 'preventDefault'
      | 'stopPropagation'
      | 'isDefaultPrevented'
      | 'isPropagationStopped'
    >
  >()
  expectTypeOf<{ delayLongPress: string }>().not.toExtend<PressResponderConfig>()
})

test('omitting the optional press configuration is safe on the first contact', () => {
  const { result } = renderHook(() => usePressEvents(null))
  expect(result.current.onStartShouldSetResponder({})).toBe(true)
})

test('disabled changes take effect before layout and cancel delayed activation', () => {
  vi.useFakeTimers()
  const onPressStart = vi.fn()
  const onLongPress = vi.fn()
  const onPress = vi.fn()
  const claims: boolean[] = []
  const event = {
    currentTarget: document.createElement('button'),
    nativeEvent: { type: 'touchstart', pageX: 20, pageY: 20 },
    persist() {},
    stopPropagation() {},
    preventDefault() {},
    altKey: false,
    detail: 1,
  }
  const { result, rerender, unmount } = renderHook(
    (disabled: boolean) => {
      const handlers = usePressEvents(null, {
        disabled,
        delayPressStart: 50,
        onPressStart,
        onPress,
        onLongPress,
      })
      useLayoutEffect(() => {
        claims.push(handlers.onStartShouldSetResponder(event))
      }, [disabled, handlers])
      return handlers
    },
    { initialProps: false }
  )
  try {
    result.current.onResponderGrant(event)
    rerender(true)
    rerender(false)
    vi.advanceTimersByTime(600)
    result.current.onResponderRelease(event)
    result.current.onClick(event)
    expect.soft(claims).toEqual([true, false, true])
    expect.soft(onPressStart).not.toHaveBeenCalled()
    expect.soft(onLongPress).not.toHaveBeenCalled()
    expect(onPress).not.toHaveBeenCalled()
    result.current.onClick({ ...event, detail: 0 })
    expect(onPress).toHaveBeenCalledOnce()
    result.current.onResponderGrant(event)
    result.current.onResponderRelease(event)
    result.current.onClick(event)
    expect(onPress).toHaveBeenCalledTimes(2)
  } finally {
    unmount()
    vi.useRealTimers()
  }
})
