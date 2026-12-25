import { getNativeCapabilities } from '@thestralui/constants'
import { expect, test, vi } from 'vitest'
import { media } from '@thestralui/config/v6-base'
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

test('media configured before Expo starts subscribes once the registry is ready', async () => {
  vi.resetModules()
  vi.stubGlobal('expo', undefined)
  const remove = vi.fn()
  const change = vi.fn()
  const addListener = vi.fn(() => ({ remove }))
  const controls = {}
  try {
    const { NativeMediaQueryList } =
      await import('../../core/react-native-media-driver/src/mediaQueryList.native')
    const query = new NativeMediaQueryList('(hover:hover)')
    expect(query.matches).toBe(false)
    query.addListener(change)
    await Promise.resolve()
    vi.stubGlobal('expo', {})
    expect(query.matches).toBe(false)
    expect(addListener).not.toHaveBeenCalled()
    vi.stubGlobal('expo', {
      modules: {
        ThestralMaterialControls: controls,
        ThestralBehaviours: {
          addListener,
          inputCapabilities: () => ({ hover: true, touch: true }),
        },
      },
    })
    expect(query.matches).toBe(true)
    await Promise.resolve()
    expect(addListener).toHaveBeenCalledOnce()
    expect(change).toHaveBeenCalled()
    expect(query.matches).toBe(true)
    const runtime = await import('@thestralui/constants')
    expect(runtime.getNativeCapabilities().modules.ThestralMaterialControls).toBe(
      controls
    )
    query.removeListener(change)
    expect(remove).toHaveBeenCalledOnce()
  } finally {
    vi.unstubAllGlobals()
    vi.resetModules()
  }
})
