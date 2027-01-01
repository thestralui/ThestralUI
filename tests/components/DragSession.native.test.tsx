import type { GestureResponderEvent } from 'react-native'
import { expect, test, vi } from 'vitest'
import { responderSession } from '../../packages/platforms/native/src/input/drag-session'

const listeners = vi.hoisted(() => ({ remove: vi.fn(), back: vi.fn(), state: vi.fn() }))
vi.mock('react-native', () => ({
  BackHandler: { addEventListener: listeners.back },
  AppState: { addEventListener: listeners.state },
}))

function contact(x: number, count = 1) {
  return {
    nativeEvent: {
      pageX: x + 100,
      pageY: 12,
      locationX: x,
      locationY: 12,
      timestamp: x + 5,
      touches: Array.from({ length: count }),
    },
  } as unknown as GestureResponderEvent
}

const movement = { translationX: 25, translationY: 0, velocityX: 700, velocityY: 0 }

function create(gesture: boolean) {
  listeners.remove.mockClear()
  listeners.back.mockReturnValue({ remove: listeners.remove })
  listeners.state.mockReturnValue({ remove: listeners.remove })
  const owner = {
    begin: vi.fn(),
    move: vi.fn(() => true),
    end: vi.fn(() => true),
    cancel: vi.fn(),
  }
  const binding = responderSession(owner, gesture)
  binding.handlers.onTouchStart(contact(20))
  return { ...binding, owner }
}

test('a native recognizer can take over before or after the responder is cancelled', () => {
  for (const before of [true, false]) {
    const { handlers, pan, owner } = create(true)
    if (before) handlers.onTouchCancel()
    pan.start()
    if (!before) handlers.onTouchCancel()
    pan.change(movement)
    pan.end(movement, true)
    pan.finalize()
    handlers.onTouchEnd(contact(45, 0))
    expect(owner.move).toHaveBeenCalledExactlyOnceWith({
      x: 45,
      y: 12,
      dx: 25,
      dy: 0,
      vx: 700,
      vy: 0,
    })
    expect(owner.end).toHaveBeenCalledTimes(1)
    expect(owner.cancel).not.toHaveBeenCalled()
    expect(listeners.remove).toHaveBeenCalledTimes(2)
  }
})

test('a failed pan still permits a tap but an interrupted one never commits', () => {
  const tap = create(true)
  tap.pan.finalize()
  tap.handlers.onTouchEnd(contact(20, 0))
  expect(tap.owner.end).toHaveBeenCalledTimes(1)
  const pending = create(true)
  pending.handlers.onTouchCancel()
  pending.pan.finalize()
  expect(pending.owner.cancel).toHaveBeenCalledTimes(1)
  expect(pending.owner.end).not.toHaveBeenCalled()
  expect(listeners.remove).toHaveBeenCalledTimes(2)
})

test('the responder path releases on Back, a second contact or termination', () => {
  for (const reason of ['back', 'contact', 'terminate']) {
    const { handlers, owner } = create(false)
    expect(handlers.onMoveShouldSetResponderCapture?.(contact(36))).toBe(true)
    if (reason === 'back') expect(listeners.back.mock.lastCall?.[1]()).toBe(true)
    else if (reason === 'contact') handlers.onTouchStart(contact(10, 2))
    else handlers.onResponderTerminate?.()
    handlers.onResponderRelease?.(contact(40, 0))
    expect(owner.end).not.toHaveBeenCalled()
    expect(owner.cancel).toHaveBeenCalledTimes(1)
    expect(listeners.remove).toHaveBeenCalledTimes(2)
  }
})
