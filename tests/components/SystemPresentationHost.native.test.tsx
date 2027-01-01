import { isNativeHost } from './nativeRendererHost'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, View, createThestralUI } from 'thestralui/styling'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import {
  collectNativeFailures,
  expectRedactedRenderFailure,
} from './nativeControlDiagnostics'
import {
  hasSystemPresentation,
  SystemPresentation,
} from '@thestralui/ui/components/overlays/presentation/system-presentation.native'

vi.mock('react-native', async (original) => {
  const native = await original<typeof import('react-native')>()
  return {
    ...native,
    Platform: { ...native.Platform, OS: 'ios' },
    findNodeHandle: (source: { tag: number }) => source.tag,
    useWindowDimensions: () => ({ width: 393, height: 852, scale: 3, fontScale: 1 }),
  }
})

test('production does not mount a positioning frame without the native presentation host', async () => {
  vi.resetModules()
  vi.stubGlobal('expo', { modules: {} })
  await import('./configure')
  const report = vi.spyOn(console, 'error').mockImplementation(() => {})
  let tree: ReturnType<typeof create> | undefined
  try {
    const { SystemPresentation: Presentation } =
      await import('@thestralui/ui/components/overlays/presentation/system-presentation.native')
    vi.stubEnv('NODE_ENV', 'production')
    const failures = await collectNativeFailures()
    await act(async () => {
      tree = create(
        <Presentation kind="dialog" open onOpenChange={vi.fn()}>
          <View testID="content" />
        </Presentation>
      )
    })
    expect(failures).toEqual([
      '[ThestralUI] Dialog on ios: Missing native module ThestralPresentation. Link it and rebuild the app.',
    ])
    expectRedactedRenderFailure(report.mock.calls)
    expect(tree!.toJSON()).toBeNull()
  } finally {
    await act(async () => tree?.unmount())
    report.mockRestore()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.resetModules()
    await import('./configure')
  }
})

test('the RTL UIKit host matches its viewport, mounts one native scroll view and reconciles controlled requests', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const expo = new Module(path)
  expo.exports = { requireNativeViewManager: () => 'PresentationContentView' }
  require.cache[path] = expo
  vi.stubGlobal('expo', { modules: { ThestralPresentation: { contentAvailable: true } } })
  const closed = vi.fn()
  const removed = vi.fn()
  const position = vi.fn()
  const element = (open: boolean, background = 'background') => (
    <ThestralUIProvider config={config} defaultTheme="dark">
      <View direction="rtl">
        <SystemPresentation
          kind="popover"
          anchorID="source"
          open={open}
          onOpenChange={closed}
          onPositionChange={position}
          onDismiss={removed}
        >
          <View testID="inside-scroll" backgroundColor={background} />
        </SystemPresentation>
      </View>
    </ThestralUIProvider>
  )
  let tree!: ReturnType<typeof create>
  try {
    expect(hasSystemPresentation()).toBe(true)
    await act(async () => {
      tree = create(element(true))
    })
    const host = () =>
      tree.root.find((node) => isNativeHost(node, 'PresentationContentView'))
    const scroll = () =>
      host().findAll(
        (node) => typeof node.type === 'string' && /scrollview/i.test(node.type)
      )[0]
    expect(host().props.appearance).toBeUndefined()
    // UIKit paints the area below the React safe-area body.
    expect(host().props.popoverBackground).toBe(config.themes.dark.background.val)
    await act(async () => {
      tree.update(element(true, '#163952'))
    })
    expect(host().props.popoverBackground).toBe('#163952')
    expect(host().props.style.width).toBe(393)
    expect(host().props.style.height).toBe(852)
    expect(
      scroll().findAll(
        (node) => typeof node.type === 'string' && node.props.testID === 'inside-scroll'
      )
    ).toHaveLength(1)
    await act(async () => {
      host().props.onViewport({ nativeEvent: { width: 320, height: 255 } })
    })
    expect(
      host().find(
        (node) => typeof node.type === 'string' && node.props.collapsable === false
      ).props.style
    ).toMatchObject({ width: 320, height: 255 })
    await act(async () => {
      scroll().props.onContentSizeChange(320, 280)
    })
    // preferredContentSize only sizes the anchored iPad presentation.
    // A compact UIKit sheet also needs a detent bound to this measurement.
    expect(host().props.snapPoints).toEqual([{ type: 'fit' }])
    expect(host().props.fitHeight).toBe(280)
    expect(host().props.fitWidth).toBe(320)
    await act(async () => {
      scroll().props.onContentSizeChange(320, 96)
    })
    expect(host().props.fitHeight).toBe(96)
    expect(host().props.style).toMatchObject({ width: 320, height: 255 })
    await act(async () => {
      host().props.onSelectedPosition({ nativeEvent: { position: 1 } })
    })
    expect(position).toHaveBeenCalledWith(1)
    expect(host().props.position).toBe(0)
    await act(async () => {
      host().props.onRemoved({ nativeEvent: { interactive: true } })
    })
    expect(closed).toHaveBeenCalledWith(false)
    expect(host().props.open).toBe(true)
    expect(removed).not.toHaveBeenCalled()
    await act(async () => {
      tree.update(element(false))
    })
    await act(async () => {
      host().props.onRemoved({ nativeEvent: { interactive: false } })
    })
    expect(removed).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree?.unmount())
    vi.unstubAllGlobals()
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})

test('an open UIKit popover follows a replaced anchor and updated window rectangles', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const anchor = { current: { tag: 4 } }
  let tree!: ReturnType<typeof create>
  const scene = (x?: number) => (
    <ThestralUIProvider config={config}>
      <SystemPresentation
        kind="popover"
        open
        anchorRef={anchor}
        anchorRect={x == null ? undefined : { x, y: 42, width: 50, height: 44 }}
        onOpenChange={vi.fn()}
      >
        <View />
      </SystemPresentation>
    </ThestralUIProvider>
  )
  try {
    await act(async () => {
      tree = create(scene())
    })
    const host = tree.root.find((node) => isNativeHost(node, 'PresentationContentView'))
    expect(host.props.anchorTag).toBe(4)
    anchor.current = { tag: 11 }
    await act(async () => tree.update(scene()))
    expect(host.props.anchorTag).toBe(11)
    const move = (x: number) => act(async () => tree.update(scene(x)))
    for (const x of [1, 120]) {
      await move(x)
      expect(host.props.anchorRect).toEqual({ x, y: 42, width: 50, height: 44 })
      expect(host.props.anchorTag).toBeUndefined()
      expect(host.props.open).toBe(true)
    }
  } finally {
    await act(async () => tree?.unmount())
  }
})
