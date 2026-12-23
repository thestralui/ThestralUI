import './primitiveHostContracts'
import { getNativeCapabilities } from '@thestralui/constants'
import { expect, test, vi } from 'vitest'
import { createNativeToastQueue } from '../toast/src/dispatchNativeToast.native'

test('Material Snackbar keeps the description, routes the current action once and ignores stale dismissals', async () => {
  const material = getNativeCapabilities().modules.ThestralMaterialControls
  const showToast = vi.fn(),
    dismissToast = vi.fn(),
    onClick = vi.fn()
  const callbacks: Array<(state: string) => void> = []
  showToast.mockImplementation(
    () =>
      new Promise((resolve) => {
        callbacks.push(resolve)
      })
  )
  const initial = { showToast: material.showToast, dismissToast: material.dismissToast }
  Object.assign(material, { showToast, dismissToast })
  try {
    const queue = createNativeToastQueue()
    const note = {
      id: 20,
      title: <>Saved {2}</>,
      description: 'To Library',
      action: { label: 'Undo', onClick },
    }
    queue.dispatch(note, { duration: 3000 })
    expect(showToast).toHaveBeenCalledExactlyOnceWith({
      id: '20',
      title: 'Saved 2',
      description: 'To Library',
      duration: 3000,
      action: 'Undo',
    })
    queue.dispatch({ ...note, title: 'Saved 3' }, { duration: 3000 })
    expect(dismissToast).toHaveBeenCalledExactlyOnceWith('20')
    callbacks[0]('action')
    await Promise.resolve()
    expect(onClick).not.toHaveBeenCalled()
    callbacks[1]('action')
    await Promise.resolve()
    expect(onClick).toHaveBeenCalledOnce()
    queue.dispatch({ ...note, id: 21 }, { duration: 3000 })
    queue.dismiss(21)
    expect(dismissToast).toHaveBeenLastCalledWith('21')
    callbacks[2]('action')
    await Promise.resolve()
    expect(onClick).toHaveBeenCalledOnce()
    queue.dispose()
  } finally {
    Object.assign(material, initial)
  }
})
