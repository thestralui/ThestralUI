import { isNativeHost } from './nativeRendererHost'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import {
  ActionPresentationProvider,
  useActionPresentation,
  type PresentationActions,
} from '@thestralui/glass/action'
import { PortalProvider } from '@thestralui/portal'
import { PresentationButton } from '../glass/src/PresentationButton'
import { createRef, useImperativeHandle } from 'react'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const openChooser = vi.hoisted(() => vi.fn())
vi.mock('react-native', async (load) => {
  const native = await load<typeof import('react-native')>()
  return {
    ...native,
    Platform: { ...native.Platform, OS: 'android' },
    useWindowDimensions: () => ({ width: 393, height: 852, scale: 3, fontScale: 1 }),
    BackHandler: { addEventListener: () => ({ remove() {} }) },
    Share: { share: openChooser, sharedAction: 'shared' },
  }
})

test('keeps the share preview and its actions inside an Android dialog window until dismissal', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const api = createRef<PresentationActions>()
  function Venue() {
    const actions = useActionPresentation()
    useImperativeHandle(api, () => actions)
    return <View testID="venue-behind-preview" />
  }
  let tree!: ReturnType<typeof create>
  const request = {
    title: 'Dinner',
    items: [{ type: 'text' as const, value: 'Amber Window' }],
  }
  const start = () => api.current!.share(request)
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const expo = new Module(path)
  const requireView = vi.fn(() => 'MaterialPresentationWindow')
  expo.exports = { requireNativeViewManager: requireView }
  require.cache[path] = expo
  vi.stubGlobal('expo', {
    modules: { ThestralMaterial: { presentationWindowAvailable: true } },
  })
  const windows = () =>
    tree.root.findAll((node) => isNativeHost(node, 'MaterialPresentationWindow'))
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <PortalProvider>
            <ActionPresentationProvider>
              <Venue />
            </ActionPresentationProvider>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    let result!: ReturnType<PresentationActions['share']>
    await act(async () => {
      result = start()
    })
    expect(windows()).toHaveLength(1)
    const preview = windows()[0]
    expect(requireView).toHaveBeenCalledWith(
      'ThestralMaterial',
      'MaterialPresentationWindow'
    )
    expect(preview.props.style).toMatchObject({ width: 393, height: 852 })
    await act(async () =>
      preview.props.onViewport({ nativeEvent: { width: 400, height: 600 } })
    )
    expect(windows()[0].props.style).toMatchObject({ width: 400, height: 600 })
    expect(preview.findAllByProps({ testID: 'venue-behind-preview' })).toHaveLength(0)
    expect(preview.findAllByProps({ testID: 'share-items' }).length).toBeGreaterThan(0)
    await act(async () => preview.props.onRequestClose())
    await expect(result).resolves.toEqual({ completed: false, activityType: null })
    expect(windows()).toHaveLength(0)
    expect(
      tree.root.findAllByProps({ testID: 'venue-behind-preview' }).length
    ).toBeGreaterThan(0)

    const chooser = Promise.withResolvers<{ action: string }>()
    openChooser.mockReturnValueOnce(chooser.promise)
    await act(async () => {
      result = start()
    })
    const share = windows()[0]
      .findAllByProps({ testID: 'share-items' })
      .find((node) => typeof node.props.onPress === 'function')!
    let selection!: Promise<void>
    await act(async () => {
      selection = share.props.onPress()
    })
    expect(openChooser).toHaveBeenCalledOnce()
    await act(async () => windows()[0].props.onRequestClose())
    expect(windows()).toHaveLength(1)
    await act(async () => {
      chooser.resolve({ action: 'shared' })
      await selection
    })
    await expect(result).resolves.toEqual({ completed: true, activityType: null })
    expect(windows()).toHaveLength(0)
  } finally {
    if (tree) await act(async () => tree.unmount())
    vi.unstubAllGlobals()
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})

test.each(['light', 'dark'] as const)(
  'paints a theme-foreground ring on Android input focus in %s appearance',
  async (appearance) => {
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    let tree!: ReturnType<typeof create>
    try {
      await act(async () => {
        tree = create(
          <ThestralUIProvider config={config} defaultTheme={appearance}>
            <PresentationButton testID="preview-action" onPress={() => {}} />
          </ThestralUIProvider>
        )
      })
      const button = () =>
        tree.root.find(
          (node) => isNativeHost(node, 'View') && node.props.testID === 'preview-action'
        )
      const paint = () => Object.assign({}, ...[button().props.style].flat(Infinity))
      const rest = paint()
      expect(rest.outlineWidth ?? 0).toBe(0)
      await act(async () => button().props.onFocus({ nativeEvent: {} }))
      expect(paint()).toMatchObject({
        outlineWidth: 2,
        outlineStyle: 'solid',
        outlineColor: config.themes[appearance].color.val,
        outlineOffset: -2,
        minHeight: rest.minHeight,
      })
      expect(paint().borderWidth).toBe(rest.borderWidth)
      await act(async () => button().props.onBlur({ nativeEvent: {} }))
      expect(paint()).toEqual(rest)
    } finally {
      if (tree) await act(async () => tree.unmount())
    }
  }
)
