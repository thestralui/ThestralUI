import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

vi.mock('react-native', async (original) => {
  const native = await original<typeof import('react-native')>()
  return {
    ...native,
    Platform: { ...native.Platform, OS: 'ios' },
    I18nManager: { isRTL: false },
    processColor: (color: string) => color,
  }
})

test('the mounted iOS gauge derives circular width from measured height and releases horizontal bars to their parent', async () => {
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const expo = new Module(path)
  expo.exports = { requireNativeViewManager: () => 'GaugeTrackView' }
  require.cache[path] = expo
  vi.stubGlobal('expo', { modules: { ThestralGlass: { gaugeAvailable: true } } })
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree: ReturnType<typeof create> | undefined
  try {
    const { Gauge } = await import('../glass/src/Gauge.native')
    const element = (variant: 'linear' | 'capacity' | 'circular') => (
      <ThestralUIProvider config={config} defaultTheme="light">
        <Gauge label="Cashback" value={1} max={1} variant={variant} />
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = create(element('circular'))
    })
    const mounted = tree!
    const track = () => mounted.root.findByType('GaugeTrackView' as any)
    const initial = track()
    const circular = { alignSelf: 'flex-start', aspectRatio: 1, height: 52 }
    const bar = { alignSelf: 'stretch', height: 18 }
    expect(initial.props.style).toEqual(circular)
    for (const variant of ['linear', 'circular', 'capacity'] as const) {
      await act(async () => {
        mounted.update(element(variant))
      })
      expect(track()).toBe(initial)
      expect(track().props.style).toEqual(variant === 'circular' ? circular : bar)
    }
  } finally {
    await act(async () => tree?.unmount())
    vi.unstubAllGlobals()
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})
