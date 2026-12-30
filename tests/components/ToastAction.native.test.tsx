import './configure'
import { getNativeCapabilities } from 'thestralui/styling'
import { getBurnt } from 'thestralui/native'
import { expect, test, vi } from 'vitest'
import { createNativeToastQueue } from '@thestralui/ui/components/overlays/toast/dispatch-native-toast.native'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
  Alert: { alert: vi.fn() },
}))

test('action toasts use distinct sessions for dismissal, replacement and disposal', async () => {
  const burnt = getBurnt()
  const saved = { ...burnt.state }
  const host = getNativeCapabilities().modules.ThestralPresentation
  const before = { alert: host.alert, dismissAlert: host.dismissAlert }
  const results: ((value: { action: string | null }) => void)[] = []
  const alert = vi.fn(
    (_request: { id: string; actions: { id: string; title: string }[] }) =>
      new Promise((resolve) => {
        results.push(resolve)
      })
  )
  const dismissAlert = vi.fn().mockResolvedValue(undefined)
  const onClick = vi.fn()
  const onDismiss = vi.fn()
  const cancel = vi.fn()
  try {
    Object.assign(host, { alert, dismissAlert })
    burnt.set({ enabled: true, toast: vi.fn(), dismissAllAlerts: vi.fn() })
    const queue = createNativeToastQueue()
    const toast = {
      id: 'news',
      title: 'Update',
      action: { label: 'Read', onClick },
      onDismiss,
    }
    const options = { duration: 3000 }
    queue.dispatch(toast, options)
    const first = alert.mock.calls[0][0]
    expect(first.actions.map((b) => b.title)).toEqual(['Read'])
    queue.dismiss('news')
    expect(dismissAlert).toHaveBeenCalledExactlyOnceWith(first.id)
    expect(onDismiss).toHaveBeenCalledOnce()
    queue.dispatch(toast, { ...options, closeLabel: 'Fermer' })
    const second = alert.mock.calls[1][0]
    expect(second.actions.map((b) => b.title)).toEqual(['Fermer', 'Read'])
    results[0]({ action: first.actions[0].id })
    await Promise.resolve()
    expect(onClick).not.toHaveBeenCalled()
    queue.dispatch({ ...toast, cancel: { label: 'Stop', onClick: cancel } }, options)
    const third = alert.mock.calls[2][0]
    results[1]({ action: second.actions[1].id })
    await Promise.resolve()
    expect(onClick).not.toHaveBeenCalled()
    expect(onDismiss).toHaveBeenCalledOnce()
    results[2]({ action: third.actions[0].id })
    await Promise.resolve()
    expect(cancel).toHaveBeenCalledOnce()
    expect(onDismiss).toHaveBeenCalledTimes(2)
    queue.dispatch(toast, options)
    const last = alert.mock.calls[3][0]
    queue.dispose()
    const ids = alert.mock.calls.map(([request]) => request.id)
    expect(ids).toEqual(Array(4).fill(expect.any(String)))
    expect(new Set(ids).size).toBe(4)
    expect(dismissAlert.mock.calls).toEqual([[first.id], [second.id], [last.id]])
    results[3]({ action: last.actions[0].id })
    await Promise.resolve()
    expect(onClick).not.toHaveBeenCalled()
    expect(onDismiss).toHaveBeenCalledTimes(2)
  } finally {
    Object.assign(host, before)
    burnt.set(saved)
  }
})
