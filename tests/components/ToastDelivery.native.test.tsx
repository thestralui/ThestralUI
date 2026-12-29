import './configure'
import { act, renderHook } from '@testing-library/react-native'
import { getBurnt, getGestureHandler } from 'thestralui/native'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createNativeToastQueue } from '@thestralui/ui/components/overlays/toast/dispatch-native-toast.native'
import { ToastState, toast } from '@thestralui/ui/components/overlays/toast/toast-state'
import { useAnimatedDragGesture } from '@thestralui/ui/behaviors/gestures/use-animated-drag-gesture.native'

const original = { ...getBurnt().state }
const show = vi.fn()
const dismiss = vi.fn()
const options = { duration: 2000 }

beforeEach(() => {
  vi.useFakeTimers()
  getBurnt().set({ enabled: true, toast: show, dismissAllAlerts: dismiss })
})
afterEach(() => {
  toast.dismiss()
  getBurnt().set(original)
  vi.clearAllMocks()
  vi.useRealTimers()
})

test('disposing an old iOS queue cannot close a newer presentation', () => {
  const a = createNativeToastQueue()
  const b = createNativeToastQueue()
  a.dispatch({ id: 'a', title: 'A' }, options)
  b.dispatch({ id: 'b', title: 'B' }, options)
  dismiss.mockClear()
  a.dispose()
  expect(dismiss).not.toHaveBeenCalled()
  b.dispose()
  expect(dismiss).toHaveBeenCalledOnce()
})

test('iOS dispatches a loading notice and can replace it', () => {
  const queue = createNativeToastQueue()
  queue.dispatch({ id: 'busy', title: 'Loading', type: 'loading' }, options)
  expect(show).toHaveBeenCalledWith(expect.objectContaining({ title: 'Loading' }))
  queue.dispatch({ id: 'busy', title: 'Done' }, options)
  expect(show).toHaveBeenCalledWith(expect.objectContaining({ title: 'Done' }))
  queue.dispose()
})

test('iOS reads text from custom JSX', () => {
  const queue = createNativeToastQueue()
  queue.dispatch({ id: 'jsx', title: undefined, jsx: <>Save {2}</> }, options)
  expect(show).toHaveBeenCalledWith(expect.objectContaining({ title: 'Save 2' }))
  queue.dispose()
})

test('native completion and root disposal retire their notices', () => {
  const queue = createNativeToastQueue()
  const unsubscribe = ToastState.subscribe((item) => {
    if ('title' in item) queue.dispatch(item, options)
  })
  try {
    toast('first')
    vi.advanceTimersByTime(2000)
    expect(toast.getToasts()).toHaveLength(0)
    toast('second')
    queue.dispose()
    expect(toast.getToasts()).toHaveLength(0)
  } finally {
    unsubscribe()
    queue.dispose()
  }
})

test('a canceled RNGH swipe cannot dismiss even after passing the threshold', () => {
  const gestures = getGestureHandler()
  const saved = { ...gestures.state }
  const pan = {
    withRef: vi.fn().mockReturnThis(),
    shouldCancelWhenOutside: vi.fn().mockReturnThis(),
    runOnJS: vi.fn().mockReturnThis(),
    activeOffsetX: vi.fn(),
    failOffsetY: vi.fn(),
    onStart: vi.fn().mockReturnThis(),
    onChange: vi.fn().mockReturnThis(),
    onEnd: vi.fn().mockReturnThis(),
    onFinalize: vi.fn().mockReturnThis(),
  }
  gestures.set({ enabled: true, Gesture: { Pan: () => pan } })
  const onCancel = vi.fn()
  const onDismiss = vi.fn()
  try {
    renderHook(() =>
      useAnimatedDragGesture({
        direction: 'right',
        threshold: 20,
        onDragMove: vi.fn(),
        onDismiss,
        onCancel,
      })
    )
    act(() => {
      pan.onStart.mock.calls[0][0]()
      pan.onEnd.mock.calls[0][0](
        { translationX: 100, translationY: 0, velocityX: 500 },
        false
      )
      pan.onFinalize.mock.calls[0][0]({}, false)
    })
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onDismiss).not.toHaveBeenCalled()
  } finally {
    gestures.set(saved)
  }
})
