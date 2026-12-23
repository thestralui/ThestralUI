import './primitiveHostContracts'
import { getNativeCapabilities } from '@thestralui/constants'
import { getBurnt } from '@thestralui/native'
import { expect, test, vi } from 'vitest'
import { createNativeToastQueue } from '../toast/src/dispatchNativeToast.native'

test('the native primitive contracts ran in the iOS compatibility startup configuration', () => {
  expect(getNativeCapabilities()).toMatchObject({
    platform: 'ios',
    version: 26,
    liquidGlassActive: false,
  })
})

test('an unlinked iOS toast host fails immediately and a linked host updates and dismisses by id', () => {
  const burnt = getBurnt(),
    saved = burnt.state
  const toast = vi.fn(),
    dismissAllAlerts = vi.fn()
  try {
    burnt.set({ enabled: false, toast: null, dismissAllAlerts: null })
    expect(() => createNativeToastQueue()).toThrow(/Toast on ios.*setup-burnt/)
    burnt.set({ enabled: true, toast, dismissAllAlerts })
    const queue = createNativeToastQueue()
    const options = { duration: 4500 }
    queue.dispatch({ id: 0, title: 'Fetching', type: 'loading' }, options)
    expect(toast).not.toHaveBeenCalled()
    queue.dispatch({ id: 0, title: <>Ready {2}</>, description: 'Saved' }, options)
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Ready 2', message: 'Saved', duration: 4.5 })
    )
    queue.dispatch({ id: 0, title: 'Updated' }, options)
    expect(dismissAllAlerts).toHaveBeenCalledTimes(1)
    queue.dismiss(1)
    expect(dismissAllAlerts).toHaveBeenCalledTimes(1)
    queue.dismiss(0)
    expect(dismissAllAlerts).toHaveBeenCalledTimes(2)
    queue.dispose()
  } finally {
    burnt.set(saved)
  }
})
