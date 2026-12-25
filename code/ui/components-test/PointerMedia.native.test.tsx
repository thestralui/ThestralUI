import { getNativeCapabilities } from '@thestralui/constants'
import { expect, test, vi } from 'vitest'
import { media } from '../../core/config/src/media'
import { NativeMediaQueryList } from '../../core/react-native-media-driver/src/mediaQueryList.native'

test('native pointer and touch media follow device changes at a constant viewport', () => {
  const bridge = getNativeCapabilities().modules.ThestralBehaviours
  const remove = vi.fn()
  let publish!: (flags: typeof state) => void
  let state = { hover: false, touch: true }
  bridge.inputCapabilities = () => state
  bridge.addListener = vi.fn((name, listener) => {
    expect(name).toBe('onInputCapabilities')
    publish = listener
    return { remove }
  })
  const hover = new NativeMediaQueryList(
    '(' + Object.entries(media.hoverable)[0].join(':') + ')'
  )
  const touch = new NativeMediaQueryList(
    '(' + Object.entries(media.touchable)[0].join(':') + ')'
  )
  const change = vi.fn()
  try {
    expect([hover.matches, touch.matches]).toEqual([false, true])
    hover.addListener(change)
    touch.addListener(change)
    publish((state = { hover: true, touch: true }))
    expect([hover.matches, touch.matches]).toEqual([true, true])
    publish((state = { hover: true, touch: false }))
    expect([hover.matches, touch.matches]).toEqual([true, false])
    expect(change).toHaveBeenCalled()
    expect(bridge.addListener).toHaveBeenCalledOnce()
    hover.removeListener(change)
    expect(remove).not.toHaveBeenCalled()
    touch.removeListener(change)
    expect(remove).toHaveBeenCalledOnce()
    state = { hover: false, touch: false }
    expect(hover.matches).toBe(false)
  } finally {
    hover.removeListener(change)
    touch.removeListener(change)
    delete bridge.inputCapabilities
    delete bridge.addListener
  }
})
