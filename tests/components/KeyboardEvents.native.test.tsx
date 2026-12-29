import './configure'
import { useKeyboardFrame } from '@thestralui/ui/runtime/hook-ports'
import { act, cleanup, renderHook } from '@testing-library/react-native'
import { AppState, Dimensions, Keyboard, type KeyboardEventName } from 'react-native'
import { afterEach, expect, test, vi } from 'vitest'

const platform = vi.hoisted(() => ({ os: 'ios' }))
vi.mock('react-native', async (load) => {
  const native = await load<typeof import('react-native')>()
  const listen = () => vi.fn(() => ({ remove: vi.fn() }))
  return {
    ...native,
    Platform: {
      ...native.Platform,
      get OS() {
        return platform.os
      },
    },
    Keyboard: {
      ...native.Keyboard,
      metrics: vi.fn(),
      scheduleLayoutAnimation: vi.fn(),
      addListener: listen(),
    },
    AppState: { ...native.AppState, addEventListener: listen() },
    Dimensions: {
      ...native.Dimensions,
      get: () => ({ width: 400, height: 800, scale: 1, fontScale: 1 }),
      addEventListener: listen(),
    },
  }
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.mocked(Keyboard.metrics).mockReturnValue(undefined)
  platform.os = 'ios'
})

function coordinates(screenY: number) {
  return { screenY, screenX: 0, width: 400, height: 800 - screenY }
}
function emit(name: KeyboardEventName, screenY: number, duration: number) {
  const event = {
    duration,
    easing: 'keyboard' as const,
    isEventFromThisApp: true,
    startCoordinates: coordinates(800),
    endCoordinates: coordinates(screenY),
  }
  act(() => {
    for (const [key, handler] of vi.mocked(Keyboard.addListener).mock.calls) {
      if (key === name) handler(event)
    }
  })
  return event
}

test('animated keyboard moves coordinate layout and interactive updates remain immediate', () => {
  const hook = renderHook(() => useKeyboardFrame())
  const show = emit('keyboardWillShow', 500, 300)
  expect(Keyboard.scheduleLayoutAnimation).toHaveBeenCalledWith(show)
  emit('keyboardWillChangeFrame', 580, 0)
  expect(hook.result.current?.screenY).toBe(580)
  expect(Keyboard.scheduleLayoutAnimation).toHaveBeenCalledOnce()
  const hide = emit('keyboardWillHide', 800, 250)
  expect(Keyboard.scheduleLayoutAnimation).toHaveBeenCalledWith(hide)
  expect(hook.result.current).toBeUndefined()
})

test('iOS applies the final keyboard frame after a resize', () => {
  const hook = renderHook(() => useKeyboardFrame())
  emit('keyboardWillChangeFrame', 520, 250)
  emit('keyboardDidChangeFrame', 590, 0)
  expect(hook.result.current?.screenY).toBe(590)
  emit('keyboardDidChangeFrame', 800, 0)
  expect(hook.result.current).toBeUndefined()
})
test('Android refreshes stale keyboard metrics on resume and window changes', () => {
  platform.os = 'android'
  const hook = renderHook(() => useKeyboardFrame())
  emit('keyboardDidShow', 500, 0)
  vi.mocked(Keyboard.metrics).mockReturnValue(coordinates(610))
  act(() => {
    for (const [key, handler] of vi.mocked(Dimensions.addEventListener).mock.calls) {
      if (key === 'change')
        handler({ window: Dimensions.get('window'), screen: Dimensions.get('screen') })
    }
  })
  expect(hook.result.current?.screenY).toBe(610)
  vi.mocked(Keyboard.metrics).mockReturnValue(undefined)
  act(() => {
    for (const [key, handler] of vi.mocked(AppState.addEventListener).mock.calls) {
      if (key === 'change') handler('active')
    }
  })
  expect(hook.result.current).toBeUndefined()
})
