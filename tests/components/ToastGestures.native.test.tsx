import './configure'
import { renderHook } from '@testing-library/react-native'
import { getBurnt, getGestureHandler } from 'thestralui/native'
import { getNativeCapabilities } from 'thestralui/styling'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createNativeToastQueue } from '@thestralui/ui/components/overlays/toast/dispatch-native-toast.native'
import { useAnimatedDragGesture } from '@thestralui/ui/behaviors/gestures/use-animated-drag-gesture.native'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
}))

const original = { ...getBurnt().state }
const show = vi.fn()
beforeEach(() => {
  getBurnt().set({ enabled: true, toast: show, dismissAllAlerts: vi.fn() })
})
afterEach(() => {
  getBurnt().set(original)
  vi.clearAllMocks()
})

test('a locked message overrides root drag dismissal', () => {
  const queue = createNativeToastQueue()
  queue.dispatch(
    { id: 'locked', title: 'Locked', dismissible: false },
    { duration: 2000, burntOptions: { shouldDismissByDrag: true } }
  )
  expect(show).toHaveBeenCalledWith(
    expect.objectContaining({ shouldDismissByDrag: false })
  )
  queue.dispose()
})

test('preventing a native action keeps its notification available', async () => {
  const queue = createNativeToastQueue()
  const onDismiss = vi.fn()
  const host = getNativeCapabilities().modules.ThestralPresentation
  const before = { alert: host.alert, dismissAlert: host.dismissAlert }
  const alert = vi.fn(
    (_request: { id: string; actions: { id: string }[] }) => new Promise(() => {})
  )
  const dismissAlert = vi.fn().mockResolvedValue(undefined)
  const first = Promise.withResolvers<{ action: string }>()
  alert.mockReturnValueOnce(first.promise)
  try {
    Object.assign(host, { alert, dismissAlert })
    queue.dispatch(
      {
        id: 'action',
        title: 'Ready',
        onDismiss,
        action: { label: 'Retry', onClick: (event) => event.preventDefault() },
      },
      { duration: 2000 }
    )
    const request = alert.mock.calls[0][0]
    first.resolve({ action: request.actions[0].id })
    await first.promise
    expect(onDismiss).not.toHaveBeenCalled()
    expect(alert).toHaveBeenCalledTimes(2)
    const retry = alert.mock.calls[1][0]
    expect(retry.id).not.toBe(request.id)
    expect(retry.actions).toEqual(request.actions)
    queue.dismiss('action')
    expect(dismissAlert).toHaveBeenCalledExactlyOnceWith(retry.id)
    expect(onDismiss).toHaveBeenCalledOnce()
  } finally {
    queue.dispose()
    Object.assign(host, before)
  }
})

test('a short swipe threshold activates the gesture before ten points', () => {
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
  try {
    renderHook(() =>
      useAnimatedDragGesture({
        direction: 'horizontal',
        threshold: 4,
        onDragMove: vi.fn(),
        onDismiss: vi.fn(),
        onCancel: vi.fn(),
      })
    )
    const [left, right] = pan.activeOffsetX.mock.calls[0][0]
    expect(right).toBeLessThan(4)
    expect(left).toBeGreaterThan(-4)
  } finally {
    gestures.set(saved)
  }
})
