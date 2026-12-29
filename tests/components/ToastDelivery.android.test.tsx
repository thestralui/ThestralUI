import './configure'
import { getNativeCapabilities } from 'thestralui/styling'
import { expect, test, vi } from 'vitest'
import { createNativeToastQueue } from '@thestralui/ui/components/overlays/toast/dispatch-native-toast.native'

test('number and string toast IDs can be dismissed independently', () => {
  const material = getNativeCapabilities().modules.ThestralMaterialControls
  const original = { showToast: material.showToast, dismissToast: material.dismissToast }
  const showToast = vi.fn().mockReturnValue(new Promise(() => {}))
  const dismissToast = vi.fn()
  Object.assign(material, { showToast, dismissToast })
  const queue = createNativeToastQueue()
  try {
    for (const id of [42, '42'])
      queue.dispatch({ id, title: 'Ready' }, { duration: 2000 })
    queue.dismiss(42)
    queue.dismiss('42')
    const ids = showToast.mock.calls.map(([notice]) => notice.id)
    expect(new Set(ids).size).toBe(2)
    expect(dismissToast.mock.calls.map(([id]) => id)).toEqual(ids)
  } finally {
    queue.dispose()
    Object.assign(material, original)
  }
})

test.each(['action', 'cancel', 'timeout', 'dismissed'] as const)(
  'Material returns %s independently of the two authored choices',
  async (result) => {
    const material = getNativeCapabilities().modules.ThestralMaterialControls
    const original = {
      showToast: material.showToast,
      dismissToast: material.dismissToast,
    }
    const showToast = vi.fn().mockResolvedValue(result)
    Object.assign(material, { showToast, dismissToast: vi.fn() })
    const queue = createNativeToastQueue()
    const onDismiss = vi.fn()
    const onAutoClose = vi.fn()
    const action = { label: 'Replace', onClick: vi.fn() }
    const cancel = { label: 'Keep', onClick: vi.fn() }
    try {
      queue.dispatch(
        { id: 'upload', title: 'Conflict', action, cancel, onDismiss, onAutoClose },
        { duration: 2000 }
      )
      await Promise.resolve()
      expect(showToast.mock.calls[0][0]).toMatchObject({
        action: 'Replace',
        cancel: 'Keep',
      })
      expect(action.onClick).toHaveBeenCalledTimes(Number(result === 'action'))
      expect(cancel.onClick).toHaveBeenCalledTimes(Number(result === 'cancel'))
      expect(onDismiss).toHaveBeenCalledTimes(Number(result !== 'timeout'))
      expect(onAutoClose).toHaveBeenCalledTimes(Number(result === 'timeout'))
    } finally {
      queue.dispose()
      Object.assign(material, original)
    }
  }
)

test('a swiped or replaced Material message never reports expiry', async () => {
  const material = getNativeCapabilities().modules.ThestralMaterialControls
  const show = material.showToast
  const dismiss = material.dismissToast
  material.showToast = vi.fn().mockResolvedValue('dismissed')
  material.dismissToast = vi.fn()
  const queue = createNativeToastQueue()
  const onDismiss = vi.fn()
  const onAutoClose = vi.fn()
  try {
    queue.dispatch(
      { id: 'upload', title: 'Done', description: 'Saved', onDismiss, onAutoClose },
      { duration: 2000 }
    )
    await Promise.resolve()
    expect(onAutoClose).not.toHaveBeenCalled()
    expect(onDismiss).toHaveBeenCalledOnce()
  } finally {
    queue.dispose()
    material.showToast = show
    material.dismissToast = dismiss
  }
})
