import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, Text, ThestralUIProvider } from '@thestralui/core'
import { act, create } from 'react-test-renderer'
import type { FormSheetProps } from 'react-native-screens/experimental'
import { expect, test, vi } from 'vitest'
import { SafeAreaInsetsContext } from '../sheet/src/useSafeAreaInsets.native'

vi.mock('react-native', async (original) => {
  const native = await original<typeof import('react-native')>()
  const window = { width: 1280, height: 800, scale: 2, fontScale: 2 }
  return {
    ...native,
    Platform: { ...native.Platform, OS: 'android' },
    Dimensions: { ...native.Dimensions, get: () => window },
    useWindowDimensions: () => window,
  }
})

test('a Material editor respects the dialog keyboard edge without subtracting bars or resizing twice', async () => {
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const expo = new Module(path)
  expo.exports = { requireNativeViewManager: (_module: string, name: string) => name }
  require.cache[path] = expo
  vi.stubGlobal('expo', {
    modules: {
      ThestralMaterial: {
        sheetBackdropBoundsAvailable: true,
        sheetKeyboardBoundsAvailable: true,
      },
    },
  })
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const Host = ({ children }: FormSheetProps) => <>{children}</>
  let tree!: ReturnType<typeof create>
  try {
    const { MaterialSheet } = await import('../sheet/src/materialSheet.native')
    const scene = (position: number, adjust = true) => (
      <ThestralUIProvider config={config}>
        <SafeAreaInsetsContext.Provider
          value={{ top: 24, right: 0, bottom: 56, left: 0 }}
        >
          <MaterialSheet
            Host={Host}
            open
            moveOnKeyboardChange={adjust}
            position={position}
            snapPoints={[
              { type: 'percent', value: 100 },
              { type: 'percent', value: 40 },
            ]}
            onOpenChange={vi.fn()}
            onPositionChange={vi.fn()}
            onDismiss={vi.fn()}
            aria-label="Editor"
          >
            <Text>Search</Text>
          </MaterialSheet>
        </SafeAreaInsetsContext.Provider>
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = create(scene(0))
    })
    const anchor = () => tree.root.findByType('MaterialSheetBackdropAnchor' as any)
    const frame = () =>
      tree.root.find(
        (node) =>
          typeof node.type === 'string' && node.props.accessibilityLabel === 'Editor'
      ).props.style.maxHeight
    const viewport = (height: number) =>
      act(() => anchor().props.onKeyboardViewport({ nativeEvent: { height } }))
    expect(frame()).toBe(672)
    expect(anchor().props.avoidKeyboard).toBe(true)
    expect(anchor().props.startExpanded).toBeUndefined()
    // A docked IME at y730px and content starting at y144px leave 293dp.
    viewport(293)
    expect(frame()).toBe(293)
    await act(async () => tree.update(scene(1)))
    expect(frame()).toBe(216)
    await act(async () => tree.update(scene(0, false)))
    expect(anchor().props.avoidKeyboard).toBe(false)
    expect(frame()).toBe(672)
    await act(async () => tree.update(scene(0)))
    viewport(250)
    expect(frame()).toBe(250)
    viewport(0)
    expect(frame()).toBe(672)
    viewport(293)
    act(() => tree.root.findByType(Host).props.onDidDisappear())
    expect(frame()).toBe(672)
  } finally {
    await act(async () => tree?.unmount())
    vi.unstubAllGlobals()
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})

test('a collapsed sheet keeps its navigation allowance until Android reports the physical peek', async () => {
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const expo = new Module(path)
  expo.exports = { requireNativeViewManager: (_module: string, name: string) => name }
  require.cache[path] = expo
  vi.stubGlobal('expo', {
    modules: {
      ThestralMaterial: {
        sheetBackdropBoundsAvailable: true,
        sheetLayout: {
          maxWidth: 640,
          addsNavigationInset: true,
          reportsZeroPeekInset: true,
          supportsInitialExpansion: true,
        },
      },
    },
  })
  const Host = ({ children }: FormSheetProps) => <>{children}</>
  let tree!: ReturnType<typeof create>
  try {
    const { MaterialSheet } = await import('../sheet/src/materialSheet.native')
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <SafeAreaInsetsContext.Provider
            value={{ top: 24, right: 0, bottom: 56, left: 0 }}
          >
            <MaterialSheet
              Host={Host}
              open
              position={1}
              snapPoints={[
                { type: 'percent', value: 100 },
                { type: 'percent', value: 80 },
              ]}
              onOpenChange={vi.fn()}
              onPositionChange={vi.fn()}
              onDismiss={vi.fn()}
              aria-label="Filters"
            >
              <Text>Options</Text>
            </MaterialSheet>
          </SafeAreaInsetsContext.Provider>
        </ThestralUIProvider>
      )
    })
    const frame = () =>
      tree.root.find(
        (node) =>
          typeof node.type === 'string' && node.props.accessibilityLabel === 'Filters'
      ).props.style
    const peek = (inset: number) =>
      act(() =>
        tree.root
          .findByType('MaterialSheetBackdropAnchor' as any)
          .props.onPeekInset({ nativeEvent: { inset } })
      )
    expect(frame()).toMatchObject({ width: 640, maxHeight: 592 })
    expect(
      tree.root.findByType('MaterialSheetBackdropAnchor' as any).props.startExpanded
    ).toBe(false)
    act(() => tree.root.findByType(Host).props.onDidAppear())
    expect(frame().width).toBeUndefined()
    expect(frame().maxHeight).toBe(592)
    peek(56)
    expect(frame().maxHeight).toBe(592)
    peek(0)
    expect(frame().maxHeight).toBe(536)
    act(() => tree.root.findByType(Host).props.onDidDisappear())
    expect(frame().maxHeight).toBe(592)
    peek(20)
    act(() => tree.root.findByType(Host).props.onDidAppear())
    expect(frame().maxHeight).toBe(556)
  } finally {
    await act(async () => tree?.unmount())
    vi.unstubAllGlobals()
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})

test('the live dialog restores its full peek even when the activity misses the split exit', async () => {
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const expo = new Module(path)
  expo.exports = { requireNativeViewManager: (_module: string, name: string) => name }
  require.cache[path] = expo
  vi.stubGlobal('expo', {
    modules: { ThestralMaterial: { sheetBackdropBoundsAvailable: true } },
  })
  const scale = 2.625
  const Host = ({ children }: FormSheetProps) => <>{children}</>
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree!: ReturnType<typeof create>
  try {
    const { MaterialSheet } = await import('../sheet/src/materialSheet.native')
    const { MaterialSheetViewportContext } = await import('../sheet/src/SheetContext')
    let measure: ((room: number) => void) | null = null
    const native = await import('react-native')
    using dimensions = vi.spyOn(native, 'useWindowDimensions')
    dimensions.mockReturnValue({
      width: 1080 / scale,
      height: 1155 / scale,
      scale,
      fontScale: 1,
    })
    const scene = (position: number) => (
      <ThestralUIProvider config={config}>
        <SafeAreaInsetsContext.Provider value={{ top: 0, right: 0, bottom: 0, left: 0 }}>
          <MaterialSheet
            Host={Host}
            open
            position={position}
            snapPoints={[
              { type: 'percent', value: 100 },
              { type: 'percent', value: 50 },
            ]}
            onOpenChange={vi.fn()}
            onPositionChange={vi.fn()}
            onDismiss={vi.fn()}
            aria-label="Filters"
          >
            <MaterialSheetViewportContext.Consumer>
              {(onMeasure) => {
                measure = onMeasure
                return <Text>Options</Text>
              }}
            </MaterialSheetViewportContext.Consumer>
          </MaterialSheet>
        </SafeAreaInsetsContext.Provider>
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = create(scene(1))
    })
    const frame = () =>
      tree.root.find(
        (node) =>
          typeof node.type === 'string' && node.props.accessibilityLabel === 'Filters'
      ).props.style.maxHeight * scale
    const host = () => tree.root.findByType(Host).props
    const windowChanged = (pixels: number) =>
      act(() =>
        tree.root.findByType('MaterialSheetBackdropAnchor' as any).props.onPeekInset({
          nativeEvent: { inset: 0, dialogHeight: pixels / scale },
        })
      )
    windowChanged(1155)
    act(() => measure!(112 / scale))
    expect(host().detents[0]).toBeGreaterThan(0.5)
    expect(frame()).toBeCloseTo(466.5)
    // The inset is unchanged and useWindowDimensions still says 1155 px.
    windowChanged(2400)
    expect(host().detents).toEqual([0.5, 1])
    expect(frame()).toBeCloseTo(1074)
    await act(async () => tree.update(scene(0)))
    await act(async () => tree.update(scene(1)))
    expect(frame()).toBeCloseTo(451.5)
    windowChanged(2400)
    act(() => host().onDidDisappear())
    expect(frame()).toBeCloseTo(451.5)
  } finally {
    await act(async () => tree?.unmount())
    vi.unstubAllGlobals()
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})
