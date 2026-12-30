import './configure'
import { getBurnt } from 'thestralui/native'
import { expect, test, vi } from 'vitest'
import { createNativeToastQueue } from '@thestralui/ui/components/overlays/toast/dispatch-native-toast.native'

const addListener = vi.hoisted(() => vi.fn())
const dismissToastAsync = vi.hoisted(() => vi.fn())
vi.mock(
  '../../packages/thestralui/dist/esm/setup/constants/index.native.js',
  async (load) => {
    const original = await load<typeof import('thestralui/styling')>()
    return {
      ...original,
      getNativeCapabilities() {
        const capabilities = original.getNativeCapabilities()
        return {
          ...capabilities,
          modules: { ...capabilities.modules, Burnt: { addListener, dismissToastAsync } },
        }
      },
    }
  }
)

test('replacement and root disposal dismiss the matching iOS indicator without closing alerts', () => {
  const burnt = getBurnt()
  const original = { ...burnt.state }
  const show = vi.fn()
  const dismissAllAlerts = vi.fn()
  dismissToastAsync.mockReset()
  burnt.set({ enabled: true, toast: show, dismissAllAlerts })
  const first = createNativeToastQueue()
  const second = createNativeToastQueue()
  try {
    const options = { duration: 4000 }
    first.dispatch({ id: 'status', title: 'Saving', type: 'loading' }, options)
    first.dispatch({ id: 'status', title: 'Saved' }, options)
    const [loading, saved] = show.mock.calls.map(([props]) => props.presentationID)
    expect(loading).toEqual(expect.any(String))
    expect(saved).not.toBe(loading)
    expect(dismissToastAsync).toHaveBeenCalledExactlyOnceWith(loading)
    expect(dismissToastAsync.mock.invocationCallOrder[0]).toBeLessThan(
      show.mock.invocationCallOrder[1]
    )
    second.dispatch({ id: 'other', title: 'Updated' }, options)
    const latest = show.mock.calls[2][0].presentationID
    first.dispose()
    expect(dismissToastAsync).not.toHaveBeenCalledWith(latest)
    second.dispose()
    second.dispose()
    expect(dismissToastAsync.mock.calls).toEqual([[loading], [latest]])
    expect(dismissAllAlerts).not.toHaveBeenCalled()
  } finally {
    first.dispose()
    second.dispose()
    burnt.set(original)
  }
})

test('a failed Burnt presentation does not arm an expiry callback', async () => {
  const burnt = getBurnt()
  const original = { ...burnt.state }
  vi.useFakeTimers()
  const onAutoClose = vi.fn()
  const failure = Promise.reject(new Error('presentation denied'))
  // Observe the simulated host rejection even with older broken adapters.
  await expect(failure).rejects.toThrow('presentation denied')
  burnt.set({ enabled: true, toast: () => failure, dismissAllAlerts: vi.fn() })
  const queue = createNativeToastQueue()
  try {
    queue.dispatch({ id: 'denied', title: 'Message', onAutoClose }, { duration: 100 })
    await vi.advanceTimersByTimeAsync(150)
    expect(onAutoClose).not.toHaveBeenCalled()
  } finally {
    queue.dispose()
    burnt.set(original)
    vi.useRealTimers()
  }
})

test('a drag retires only its own Burnt presentation and disarms the matching timer', async () => {
  const burnt = getBurnt()
  const original = { ...burnt.state }
  const show = vi.fn()
  const onDismiss = vi.fn()
  const onAutoClose = vi.fn()
  const remove = vi.fn()
  addListener.mockReset()
  burnt.set({ enabled: true, toast: show, dismissAllAlerts: vi.fn() })
  vi.useFakeTimers()
  const queue = createNativeToastQueue()
  try {
    addListener.mockReturnValue({ remove })
    const notice = { id: 'drag', title: 'Message', onDismiss, onAutoClose }
    queue.dispatch(notice, { duration: 100 })
    queue.dispatch(notice, { duration: 100 })
    const [first, second] = show.mock.calls.map(([props]) => props.presentationID)
    expect(first).toEqual(expect.any(String))
    expect(second).not.toEqual(first)
    const [event, drag] = addListener.mock.calls[1]
    expect(event).toBe('onToastDragDismiss')
    expect(remove).toHaveBeenCalledOnce()
    drag({ presentationID: first })
    expect(onDismiss).not.toHaveBeenCalled()
    drag({ presentationID: second })
    drag({ presentationID: second })
    await vi.advanceTimersByTimeAsync(200)
    expect(remove).toHaveBeenCalledTimes(2)
    expect(onDismiss).toHaveBeenCalledExactlyOnceWith(notice)
    expect(onAutoClose).not.toHaveBeenCalled()
  } finally {
    queue.dispose()
    burnt.set(original)
    vi.useRealTimers()
  }
})
