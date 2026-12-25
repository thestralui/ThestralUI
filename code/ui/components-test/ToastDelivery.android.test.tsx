import { getNativeCapabilities } from '@thestralui/constants'
import { expect, test, vi } from 'vitest'
import { createNativeToastQueue } from '../toast/src/dispatchNativeToast.native'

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
