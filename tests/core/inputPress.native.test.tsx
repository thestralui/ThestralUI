import { renderHook, act } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'
import { useEvents } from '../../packages/thestralui/src/setup/styling/eventHandling.native'

test('text input releases do not activate a cancelled press and holds suppress taps', () => {
  vi.useFakeTimers()
  const onPress = vi.fn(),
    onPressOut = vi.fn(),
    onLongPress = vi.fn()
  const { result, unmount } = renderHook(() => {
    const host: Record<string, (event: unknown) => void> = {}
    useEvents(
      { onPress, onPressOut, onLongPress, delayLongPress: 100 },
      host,
      { current: { startedUnhydrated: false } },
      { isInput: true } as Parameters<typeof useEvents>[3]
    )
    return host
  })
  const down = { nativeEvent: { identifier: 1, pageX: 50, pageY: 40 } }
  const host = result.current
  try {
    host.onPressIn?.(down)
    host.onPressOut(down)
    expect(onPressOut).toHaveBeenCalledOnce()
    expect(onPress).not.toHaveBeenCalled()
    host.onPressIn(down)
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(onLongPress).toHaveBeenCalledWith(down)
    host.onPressOut(down)
    host.onPress(down)
    expect(onPress).not.toHaveBeenCalled()
    host.onPressIn(down)
    host.onPressOut(down)
    host.onPress(down)
    expect(onPress).toHaveBeenCalledOnce()
    host.onPressIn(down)
    host.onTouchMove({ nativeEvent: { ...down.nativeEvent, pageX: 90 } })
    act(() => {
      vi.advanceTimersByTime(101)
    })
    expect(onLongPress).toHaveBeenCalledOnce()
  } finally {
    unmount()
    vi.useRealTimers()
  }
})
