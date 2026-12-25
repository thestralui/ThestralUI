import { getBurnt } from '@thestralui/native'
import { expect, test, vi } from 'vitest'
import { createNativeToastQueue } from '../toast/src/dispatchNativeToast.native'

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
