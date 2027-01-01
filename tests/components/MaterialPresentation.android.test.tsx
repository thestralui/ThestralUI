import { fireEvent, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, Text, ThestralUIProvider } from 'thestralui/styling'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { PortalProvider } from 'thestralui/unstyled'
import {
  Sheet,
  setupNativeSheet,
  useSheetContext,
} from '@thestralui/ui/components/overlays/sheet/index'
import { getNativeCapabilities } from 'thestralui/styling'
import { Text as NativeText } from 'react-native'
import { SheetProvider } from '@thestralui/ui/components/overlays/sheet/sheet-context'
import { SheetScrollView } from '@thestralui/ui/components/overlays/sheet/sheet-scroll-view'
import { SafeAreaInsetsContext } from '@thestralui/ui/components/overlays/sheet/use-safe-area-insets.native'
import {
  getDirectShare,
  getWindowAlert,
} from '@thestralui/ui/components/overlays/presentation/presentation-host.native'
import { createContext, useContext, useEffect, useState } from 'react'
import { act, create, type ReactTestInstance } from 'react-test-renderer'
import type { FormSheetProps } from 'react-native-screens/experimental'
import { expect, test, vi } from 'vitest'
import { MaterialSheet } from '@thestralui/ui/components/overlays/sheet/material-sheet.native'
// The native test harness provides separate ESM and CommonJS context objects.
// Mount the same optional peer instance that Metro resolves for MaterialSheet.
const { SafeAreaFrameContext } =
  require('react-native-safe-area-context') as typeof import('react-native-safe-area-context')
const androidWindow = vi.hoisted(() => ({ isEdgeToEdge: false }))
vi.mock('react-native', async (load) => {
  const native = await load<typeof import('react-native')>()
  const { normalizeCSSColor } = await import('@thestralui/core/color/normalize')
  return {
    ...native,
    Platform: { ...native.Platform, OS: 'android' },
    DeviceInfo: { getConstants: () => androidWindow },
    processColor: (color: string) => {
      const rgba = normalizeCSSColor(color)
      return rgba == null ? null : ((rgba << 24) | (rgba >>> 8)) >>> 0
    },
    Dimensions: {
      ...native.Dimensions,
      get: (kind: 'window' | 'screen') => ({
        width: 412,
        height: kind === 'screen' ? 914 : 900,
        scale: 2.625,
        fontScale: 1,
      }),
    },
    useWindowDimensions: () => ({ width: 412, height: 900, scale: 2.625, fontScale: 1 }),
    UIManager: { ...native.UIManager, hasViewManagerConfig: () => false },
    BackHandler: { addEventListener: () => ({ remove() {} }) },
    Alert: { alert: vi.fn() },
    Share: { share: vi.fn(), sharedAction: 'sharedAction' },
  }
})

type RenderedHost = Pick<ReactTestInstance, 'props'> & {
  type: string | ReactTestInstance['type']
}

const base = getDefaultThestralUIConfig('native')
const config = createThestralUI({
  ...base,
  themes: {
    ...base.themes,
    light_mint: { background: '#e2f8f3', 'border-color': '#18473280', color: '#003523' },
    light_sand: { background: '#fff1d8', borderColor: '#704315', color: '#4a2c00' },
  },
})

test('an open popover and sheet follow a new light palette without remounting', async () => {
  function Host(props: FormSheetProps) {
    return props.children
  }
  const onDismiss = vi.fn()
  // Reuse the same children so only the theme subscription can update the windows.
  const windows = (
    <PortalProvider shouldAddRootHost>
      <Popover native open anchorID="save" onOpenChange={onDismiss}>
        <Popover.Content aria-label="Save">
          <Text>Save</Text>
        </Popover.Content>
      </Popover>
      <MaterialSheet
        Host={Host}
        open
        position={0}
        snapPoints={[{ type: 'percent', value: 50 }]}
        onPositionChange={vi.fn()}
        onOpenChange={onDismiss}
        onDismiss={onDismiss}
      >
        <Text>Details</Text>
      </MaterialSheet>
    </PortalProvider>
  )
  const scene = (theme: 'light_mint' | 'light_sand' | 'light') => (
    <ThestralUIProvider config={config} defaultTheme={theme}>
      {windows}
    </ThestralUIProvider>
  )
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(scene('light_mint'), {
        createNodeMock: ({ type }) => (type === 'MaterialSheetFrame' ? {} : null),
      })
    })
    const mounted = tree
    const popup = mounted.root.findByType('MaterialDialogView' as never)
    const sheet = mounted.root.findByType(Host)
    for (const [theme, fill, border] of [
      ['light_mint', 0xffe2f8f3 | 0, 0x80184732 | 0],
      ['light_sand', 0xfffff1d8 | 0, 0xff704315 | 0],
      ['light', -1, undefined],
    ] as const) {
      if (theme !== 'light_mint') await act(async () => mounted.update(scene(theme)))
      expect(mounted.root.findByType('MaterialDialogView' as never)).toBe(popup)
      expect(mounted.root.findByType(Host)).toBe(sheet)
      expect(popup.props).toMatchObject({
        open: true,
        dark: false,
        popoverBackground: fill,
      })
      expect(popup.props.popoverBorderColor).toBe(border)
      expect(sheet.props.isOpen).toBe(true)
      expect(sheet.props.nativeContainerStyle).toEqual({
        backgroundColor: config.themes[theme].background.val,
      })
    }
    expect(onDismiss).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('Material maps the authored selection to ascending detents and reports physical dismissal', async () => {
  let current!: FormSheetProps
  const onOpenChange = vi.fn(),
    onPositionChange = vi.fn(),
    onDismiss = vi.fn()
  const mounted = vi.fn()
  function Field() {
    useEffect(() => {
      mounted()
    }, [])
    return null
  }
  function Host(props: FormSheetProps) {
    current = props
    return props.children
  }
  function element(open: boolean, theme: 'dark' | 'dark_blue' | 'light' = 'dark') {
    return (
      <ThestralUIProvider config={config} defaultTheme={theme}>
        <MaterialSheet
          Host={Host}
          open={open}
          snapPoints={[
            { type: 'percent', value: 92 },
            { type: 'percent', value: 55 },
          ]}
          position={1}
          onPositionChange={onPositionChange}
          onOpenChange={onOpenChange}
          onDismiss={onDismiss}
        >
          <Field />
        </MaterialSheet>
      </ThestralUIProvider>
    )
  }
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(element(true), {
        createNodeMock: ({ type }) => (type === 'MaterialSheetFrame' ? {} : null),
      })
    })
    expect(current.detents).toEqual([0.55, 0.92])
    expect(current.initialDetentIndex).toBe(0)
    expect(current.prefersGrabberVisible).toBe(true)
    // Screens tints the actual shape, including the grabber and system insets.
    const sheet = tree
    const host = sheet.root.findByType(Host)
    for (const theme of ['dark', 'dark_blue', 'light'] as const) {
      if (theme !== 'dark') await act(async () => sheet.update(element(true, theme)))
      expect(sheet.root.findByType(Host)).toBe(host)
      expect(current.isOpen).toBe(true)
      expect(current.nativeContainerStyle).toEqual({
        backgroundColor: config.themes[theme].background.val,
      })
    }
    expect(onDismiss).not.toHaveBeenCalled()
    current.onDetentChanged!({ nativeEvent: { index: 1 } } as never)
    expect(onPositionChange).toHaveBeenCalledExactlyOnceWith(0)
    current.onNativeDismiss!({} as never)
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
    await act(async () => tree.update(element(false)))
    current.onDidDisappear!({} as never)
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(mounted).toHaveBeenCalledTimes(1)
    await act(async () =>
      tree.update(
        <ThestralUIProvider config={config}>
          <MaterialSheet
            Host={Host}
            open
            position={1}
            snapPoints={[{ type: 'fit' }, { type: 'height', value: 100 }]}
            showsGrabber={false}
            disableDrag
            dismissOnOverlayPress={false}
            dismissOnSnapToBottom={false}
            onOpenChange={onOpenChange}
            onPositionChange={onPositionChange}
            onDismiss={onDismiss}
          >
            <Field />
          </MaterialSheet>
        </ThestralUIProvider>
      )
    )
    expect(current.detents).toEqual([100 / 900, 1])
    expect(current.prefersGrabberVisible).toBe(false)
    expect(
      tree.root.findByType('MaterialSheetBackdropAnchor' as never).props
    ).toMatchObject({
      disableDrag: true,
      hideable: false,
      dismissOnTouchOutside: false,
      cancelable: false,
    })
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('fractional detents keep fixed sheet actions inside the visible content area', async () => {
  function Host(props: FormSheetProps) {
    return props.children
  }
  function element(position: number) {
    return (
      <ThestralUIProvider config={config}>
        <SafeAreaInsetsContext.Provider
          value={{ top: 49, right: 0, bottom: 24, left: 0 }}
        >
          <MaterialSheet
            Host={Host}
            open
            position={position}
            snapPoints={[
              { type: 'percent', value: 100 },
              { type: 'percent', value: 50 },
            ]}
            onPositionChange={vi.fn()}
            onOpenChange={vi.fn()}
            onDismiss={vi.fn()}
            aria-label="Filters"
          >
            <Text>Apply</Text>
          </MaterialSheet>
        </SafeAreaInsetsContext.Provider>
      </ThestralUIProvider>
    )
  }
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(element(0))
    })
    const measured = () => tree.root.findByType('MaterialSheetFrame' as never)
    expect(measured().props.style.maxHeight).toBe(914 - 49 - 24 - 48)
    await act(async () => tree.update(element(1)))
    expect(measured().props.style.maxHeight).toBe(914 / 2 - 24 - 48)
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('fixed Material stops that meet after rotation retain the selection and smaller stop', async () => {
  const native = await import('react-native')
  using dimensions = vi.spyOn(native, 'useWindowDimensions')
  const onPositionChange = vi.fn()
  function Host(props: FormSheetProps) {
    return props.children
  }
  function element(height: number, position: number) {
    dimensions.mockReturnValue({ width: 412, height, scale: 2.625, fontScale: 1 })
    return (
      <ThestralUIProvider config={config}>
        <MaterialSheet
          Host={Host}
          open
          position={position}
          snapPoints={[
            { type: 'height', value: 810 },
            { type: 'height', value: 630 },
            { type: 'percent', value: 40 },
          ]}
          onPositionChange={onPositionChange}
          onOpenChange={vi.fn()}
          onDismiss={vi.fn()}
        >
          <Text>Filters</Text>
        </MaterialSheet>
      </ThestralUIProvider>
    )
  }
  const app = render(element(900, 1))
  const host = () => app.UNSAFE_root.findByType(Host).props
  try {
    expect(host().detents).toEqual([0.4, 0.7, 0.9])
    for (const position of [0, 1]) {
      app.rerender(element(500, position))
      expect(host().detents).toEqual([0.4, 1])
      expect(host().initialDetentIndex).toBe(1)
      host().onDetentChanged({ nativeEvent: { index: 1 } })
      expect(onPositionChange).toHaveBeenLastCalledWith(position)
      host().onDetentChanged({ nativeEvent: { index: 0 } })
      expect(onPositionChange).toHaveBeenLastCalledWith(2)
    }
    app.rerender(element(900, 1))
    expect(host().detents).toEqual([0.4, 0.7, 0.9])
    expect(host().initialDetentIndex).toBe(1)
  } finally {
    app.unmount()
  }
})

test('mixed stops that round to an invalid Material half ratio merge only until resize', async () => {
  const native = await import('react-native')
  using dimensions = vi.spyOn(native, 'useWindowDimensions')
  const onPositionChange = vi.fn()
  function Host(props: FormSheetProps) {
    return props.children
  }
  function scene(height: number, position: number) {
    dimensions.mockReturnValue({ width: 412, height, scale: 2.625, fontScale: 1 })
    return (
      <ThestralUIProvider config={config}>
        <MaterialSheet
          Host={Host}
          open
          position={position}
          snapPoints={[
            { type: 'percent', value: 55 },
            { type: 'height', value: 502.7 },
            { type: 'percent', value: 40 },
          ]}
          onPositionChange={onPositionChange}
          onOpenChange={vi.fn()}
          onDismiss={vi.fn()}
        >
          <Text>Filters</Text>
        </MaterialSheet>
      </ThestralUIProvider>
    )
  }
  // Android divides the two larger doubles and passes the result to Material as a float.
  expect(502.7 / 914).toBeLessThan(0.55)
  expect(Math.fround(502.7 / 914 / 0.55)).toBe(1)
  const app = render(scene(900, 1))
  const host = () => app.UNSAFE_root.findByType(Host).props
  try {
    expect(host().detents).toEqual([0.4, 0.55, 502.7 / 900])
    for (const position of [0, 1]) {
      app.rerender(scene(914, position))
      expect(host().detents).toEqual([0.4, 0.55])
      expect(host().initialDetentIndex).toBe(1)
      host().onDetentChanged({ nativeEvent: { index: 1 } })
      expect(onPositionChange).toHaveBeenLastCalledWith(position)
      host().onDetentChanged({ nativeEvent: { index: 0 } })
      expect(onPositionChange).toHaveBeenLastCalledWith(2)
    }
    app.rerender(scene(900, 1))
    expect(host().detents).toEqual([0.4, 0.55, 502.7 / 900])
    expect(host().initialDetentIndex).toBe(2)
  } finally {
    app.unmount()
  }
})

test.each([true, false])(
  'a resized dialog fits every stop inside its window, edge-to-edge %s',
  async (edge) => {
    const native = await import('react-native')
    using dimensions = vi.spyOn(native, 'useWindowDimensions')
    androidWindow.isEdgeToEdge = edge
    function Host(props: FormSheetProps) {
      return props.children
    }
    function scene(height: number, position: number, fit = false) {
      dimensions.mockReturnValue({
        width: 412,
        height: edge ? height : height - 73,
        scale: 2.625,
        fontScale: 1,
      })
      return (
        <ThestralUIProvider config={config}>
          <SafeAreaInsetsContext.Provider
            value={{ top: 49, right: 0, bottom: 24, left: 0 }}
          >
            <MaterialSheet
              Host={Host}
              open
              position={position}
              snapPoints={
                fit
                  ? [{ type: 'fit' }]
                  : [
                      { type: 'percent', value: 100 },
                      { type: 'height', value: 300 },
                      { type: 'percent', value: 50 },
                    ]
              }
              onPositionChange={vi.fn()}
              onOpenChange={vi.fn()}
              onDismiss={vi.fn()}
              aria-label="Editor"
            >
              <Text>Apply</Text>
            </MaterialSheet>
          </SafeAreaInsetsContext.Provider>
        </ThestralUIProvider>
      )
    }
    const app = render(scene(914, 2))
    const frame = () =>
      app.UNSAFE_root.findByType('MaterialSheetFrame' as never).props.style
    try {
      expect(frame().maxHeight).toBe(914 / 2 - 24 - 48)
      app.rerender(scene(500, 2))
      expect(frame().maxHeight).toBe(500 / 2 - 24 - 48)
      app.rerender(scene(500, 1))
      expect(app.UNSAFE_root.findByType(Host).props.detents).toEqual([0.5, 0.6, 1])
      expect(frame().maxHeight).toBe(300 - 24 - 48)
      app.rerender(scene(500, 0))
      expect(frame().maxHeight).toBe(500 - 49 - 24 - 48)
      app.rerender(scene(500, 0, true))
      expect(frame().maxHeight).toBe(500 - 49 - 24)
      app.rerender(scene(914, 2))
      expect(frame().maxHeight).toBe(914 / 2 - 24 - 48)
    } finally {
      androidWindow.isEdgeToEdge = false
      app.unmount()
    }
  }
)

test('a split Material sheet keeps authored stops while scrollable content wraps', async () => {
  const native = await import('react-native')
  using dimensions = vi.spyOn(native, 'useWindowDimensions')
  const scale = 2.625
  const onPositionChange = vi.fn()
  const onLayout = vi.fn()
  const mounted = vi.fn()
  const Host = ({ children }: FormSheetProps) => <>{children}</>
  function Picker() {
    useEffect(() => {
      mounted()
    }, [])
    return <Text>Languages</Text>
  }
  function scene(pixels: number, position = 1, horizontal = false, upper = 100) {
    dimensions.mockReturnValue({
      width: 1080 / scale,
      height: pixels / scale,
      scale,
      fontScale: 1,
    })
    return (
      <ThestralUIProvider config={config}>
        <SheetProvider onlyShowContainer>
          <MaterialSheet
            Host={Host}
            open
            position={position}
            snapPoints={[
              { type: 'percent', value: upper },
              { type: 'percent', value: 50 },
            ]}
            onOpenChange={vi.fn()}
            onPositionChange={onPositionChange}
            onDismiss={vi.fn()}
            aria-label="Filters"
          >
            <Text>Filters</Text>
            <SheetScrollView testID="pane" onLayout={onLayout} horizontal={horizontal}>
              <Picker />
              <SheetScrollView testID="inner" onLayout={vi.fn()} />
            </SheetScrollView>
            <SheetScrollView testID="second" onLayout={vi.fn()} />
            <SheetScrollView testID="fixed" height={32} onLayout={vi.fn()} />
            <SheetScrollView
              testID="bounded"
              style={[{ maxHeight: 32 }]}
              onLayout={vi.fn()}
            />
            <Text>Apply</Text>
          </MaterialSheet>
        </SheetProvider>
      </ThestralUIProvider>
    )
  }
  const app = render(scene(1187))
  const host = () => app.UNSAFE_root.findByType(Host).props
  const measure = (pixels: number, id = 'pane', width = 412) =>
    act(() => {
      const pane = app.UNSAFE_root.find(
        (n) => typeof n.type === 'string' && n.props.testID === id
      )
      pane.props.onLayout({ nativeEvent: { layout: { width, height: pixels / scale } } })
    })
  const frame = () =>
    app.UNSAFE_root.findByType('MaterialSheetFrame' as never).props.style.maxHeight
  try {
    measure(128)
    measure(60, 'fixed')
    measure(60, 'bounded')
    measure(60, 'inner')
    measure(0, 'second', 0)
    expect(host().detents).toEqual([0.5, 1])
    app.rerender(scene(1155))
    measure(112)
    // Screens truncates the physical peek. The grip, heading and actions
    // consume 126 + 147 + 192 pixels before the editor can scroll.
    const peek = host().detents[0]
    expect(Math.trunc(peek * 1155) - 126 - 147 - 192).toBe(112)
    expect(peek).toBe(0.5)
    expect(frame()).toBeCloseTo((peek * 1155) / scale - 48)
    expect(host().initialDetentIndex).toBe(0)
    measure(127)
    expect(host().detents).toEqual([peek, 1])
    expect(onLayout).toHaveBeenCalledTimes(3)
    // The footer can wrap again without a new window or font scale.
    measure(107)
    const wrapped = host().detents[0]
    expect(wrapped).toBe(peek)
    measure(127)
    expect(host().detents).toEqual([wrapped, 1])
    expect(onPositionChange).not.toHaveBeenCalled()
    expect(mounted).toHaveBeenCalledTimes(1)
    app.rerender(scene(2400))
    expect(host().detents).toEqual([0.5, 1])
    // Layout events from simultaneous panes may arrive in either order.
    app.rerender(scene(1155))
    act(() => {
      measure(90, 'second')
      measure(112)
    })
    expect(host().detents).toEqual([0.5, 1])
    app.rerender(scene(1000))
    measure(0)
    expect(host().detents).toEqual([0.5, 1])
    app.rerender(scene(1155, 1, false, 51))
    measure(90)
    expect(host().detents[0]).toBe(0.5)
    expect(host().detents[0]).toBeLessThan(0.51)
    expect(host().detents[1]).toBe(0.51)
    app.rerender(scene(1155, 0))
    measure(112)
    expect(host().detents).toEqual([0.5, 1])
    app.rerender(scene(1155, 1, true))
    measure(112)
    expect(host().detents).toEqual([0.5, 1])
    host().onDetentChanged({ nativeEvent: { index: 1 } })
    expect(onPositionChange).toHaveBeenCalledExactlyOnceWith(0)
  } finally {
    app.unmount()
  }
})

test('an edge-to-edge sheet uses the measured frame when cold metrics omit the navigation bar', async () => {
  const native = await import('react-native')
  using dimensions = vi.spyOn(native, 'useWindowDimensions')
  const scale = 2.625
  const full = 2400 / scale
  const width = 1080 / scale
  const nav = 126 / scale
  const status = 63 / scale
  androidWindow.isEdgeToEdge = true
  function Host(props: FormSheetProps) {
    return props.children
  }
  function scene(height: number, percent: number, frameHeight = full, x = 0) {
    dimensions.mockReturnValue({ width, height, scale, fontScale: 1 })
    return (
      <ThestralUIProvider config={config}>
        <SafeAreaFrameContext.Provider value={{ x, y: 0, width, height: frameHeight }}>
          <SafeAreaInsetsContext.Provider
            value={{ top: status, right: 0, bottom: nav, left: 0 }}
          >
            <MaterialSheet
              Host={Host}
              open
              position={0}
              snapPoints={[{ type: 'percent', value: percent }]}
              onPositionChange={vi.fn()}
              onOpenChange={vi.fn()}
              onDismiss={vi.fn()}
              aria-label="First editor"
            >
              <Text>Apply</Text>
            </MaterialSheet>
          </SafeAreaInsetsContext.Provider>
        </SafeAreaFrameContext.Provider>
      </ThestralUIProvider>
    )
  }
  const app = render(scene(full - nav, 100))
  const maxHeight = () =>
    app.UNSAFE_root.findByType('MaterialSheetFrame' as never).props.style.maxHeight
  try {
    expect(maxHeight()).toBeCloseTo(full - status - nav - 48)
    app.rerender(scene(full - nav, 79.3))
    expect(maxHeight()).toBeCloseTo(full * 0.793 - nav - 48)
    // A late provider update must never expand a real split or a nested frame.
    const split = 1187 / scale
    app.rerender(scene(split, 50))
    expect(maxHeight()).toBeCloseTo(split / 2 - nav - 48)
    app.rerender(scene(split, 50, split))
    expect(maxHeight()).toBeCloseTo(split / 2 - nav - 48)
    app.rerender(scene(full - nav, 50, full, 12))
    expect(maxHeight()).toBeCloseTo((full - nav) / 2 - nav - 48)
    app.rerender(scene(full, 50))
    expect(maxHeight()).toBeCloseTo(full / 2 - nav - 48)
  } finally {
    androidWindow.isEdgeToEdge = false
    app.unmount()
  }
})

test('a Material reopen during dismissal keeps edits and a refused native dismissal presents again', () => {
  const mounted = vi.fn()
  const onDismiss = vi.fn()
  const onOpenChange = vi.fn()
  function Host(props: FormSheetProps) {
    useEffect(mounted, [])
    return props.children
  }
  function Field() {
    const [guests, setGuests] = useState(2)
    return <NativeText onPress={() => setGuests(guests + 1)}>{String(guests)}</NativeText>
  }
  const element = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <MaterialSheet
        Host={Host}
        open={open}
        position={0}
        snapPoints={[{ type: 'percent', value: 80 }]}
        onPositionChange={vi.fn()}
        onOpenChange={onOpenChange}
        onDismiss={onDismiss}
      >
        <Field />
      </MaterialSheet>
    </ThestralUIProvider>
  )
  const app = render(element(true))
  const host = () => app.UNSAFE_root.findByType(Host).props
  try {
    fireEvent.press(app.UNSAFE_root.findByType(NativeText))
    app.rerender(element(false))
    app.rerender(element(true))
    act(() => host().onDidDisappear({}))
    expect(mounted).toHaveBeenCalledOnce()
    expect(app.UNSAFE_root.findByType(NativeText).props.children).toBe('3')
    expect(onDismiss).not.toHaveBeenCalled()
    act(() => host().onNativeDismiss({}))
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
    act(() => host().onDidDisappear({}))
    expect(mounted).toHaveBeenCalledOnce()
    expect(app.UNSAFE_root.findByType(NativeText).props.children).toBe('3')
    expect(onDismiss).not.toHaveBeenCalled()
  } finally {
    app.unmount()
  }
})

test('changing the resting fraction keeps the Material window, child context and edits', async () => {
  const language = createContext<string | null>(null)
  const mounted = vi.fn()
  function Host(props: FormSheetProps) {
    useEffect(mounted, [])
    return props.children
  }
  function LocalField() {
    const locale = useContext(language)
    const [guests, setGuests] = useState(2)
    return (
      <NativeText accessibilityRole="button" onPress={() => setGuests(guests + 1)}>
        {locale + ' ' + guests}
      </NativeText>
    )
  }
  function element(fraction: number) {
    const authored = { defaultPosition: 1, snapPoints: [100, fraction] }
    return (
      <ThestralUIProvider config={config}>
        <language.Provider value="Dining">
          <MaterialSheet
            Host={Host}
            open
            position={authored.defaultPosition}
            snapPoints={authored.snapPoints.map((value) => ({ type: 'percent', value }))}
            onPositionChange={vi.fn()}
            onOpenChange={vi.fn()}
            onDismiss={vi.fn()}
          >
            <LocalField />
          </MaterialSheet>
        </language.Provider>
      </ThestralUIProvider>
    )
  }
  const app = render(element(59))
  const host = () => app.UNSAFE_root.findByType(Host).props
  const field = (label: string) =>
    app.UNSAFE_root.find(
      (node) => typeof node.type === 'string' && node.children.includes(label)
    )
  try {
    expect(host().detents).toEqual([0.59, 1])
    expect(host().initialDetentIndex).toBe(0)
    fireEvent.press(field('Dining 2'))
    expect(field('Dining 3')).toBeDefined()
    app.rerender(element(44))
    expect(host().detents).toEqual([0.44, 1])
    expect(host().initialDetentIndex).toBe(0)
    expect(field('Dining 3')).toBeDefined()
    expect(mounted).toHaveBeenCalledTimes(1)
  } finally {
    app.unmount()
  }
})

test('a fit detent reserves its native drag handle outside the authored content', async () => {
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <SafeAreaInsetsContext.Provider
            value={{ top: 49, right: 0, bottom: 24, left: 0 }}
          >
            <MaterialSheet
              Host={({ children }) => <>{children}</>}
              open
              position={0}
              onPositionChange={vi.fn()}
              onOpenChange={vi.fn()}
              onDismiss={vi.fn()}
              snapPoints={[{ type: 'fit' }]}
              aria-label="Choose a list"
            >
              <Text>Last choice</Text>
            </MaterialSheet>
          </SafeAreaInsetsContext.Provider>
        </ThestralUIProvider>
      )
    })
    const measured: {
      props: ReactTestInstance['props']
      findAll(predicate: (node: RenderedHost) => boolean): ReactTestInstance[]
    } = tree.root.findByType('MaterialSheetFrame' as never)
    expect(measured.props.style.paddingBottom).toBe(48)
    expect(measured.props.style.maxHeight).toBe(841)
    expect(
      measured.findAll(
        (node) => node.type === 'Text' && node.props.children === 'Last choice'
      )
    ).toHaveLength(1)
  } finally {
    await act(async () => tree?.unmount())
  }
})

const material = getNativeCapabilities().modules.ThestralMaterial
test('Android uses a native dialog for confirmation, cancellation and text fields above a sheet', async () => {
  const request = {
    title: 'Pay bill',
    actions: [
      { id: 'cancel', title: 'Cancel' },
      { id: 'authorize', title: 'Pay' },
    ],
  }
  const selected = { action: 'authorize', values: {} }
  const cancelled = { action: null, values: {} }
  material.dialog = vi
    .fn()
    .mockResolvedValueOnce(selected)
    .mockResolvedValueOnce(cancelled)
    .mockResolvedValueOnce({ ...selected, values: { amount: '50' } })
  await expect(getWindowAlert(request, true)!()).resolves.toEqual(selected)
  expect(material.dialog).toHaveBeenCalledWith(request, false, true)
  await expect(getWindowAlert(request, true)!()).resolves.toEqual(cancelled)
  const fields = [{ id: 'amount' }]
  await expect(getWindowAlert({ ...request, fields }, true)!()).resolves.toEqual({
    ...selected,
    values: { amount: '50' },
  })
  expect(material.dialog).toHaveBeenLastCalledWith({ ...request, fields }, false, true)
})
test('direct and default shares launch the system chooser, explicit previews require native confirmation', async () => {
  material.shareText = vi.fn().mockResolvedValue({ completed: true, activityType: null })
  material.dialog = vi
    .fn()
    .mockResolvedValueOnce({ action: 'cancel' })
    .mockResolvedValueOnce({ action: 'share' })
  const request = { title: 'Dinner', items: [{ type: 'text' as const, value: 'Venue' }] }
  for (const direct of [true, undefined])
    await expect(getDirectShare({ ...request, direct })!()).resolves.toEqual({
      completed: true,
      activityType: null,
    })
  expect(material.shareText).toHaveBeenCalledTimes(2)
  expect(material.dialog).not.toHaveBeenCalled()
  const preview = getDirectShare(
    { ...request, direct: false, shareLabel: 'Partager', cancelLabel: 'Annuler' },
    true
  )!
  request.items[0].value = 'Replaced'
  await expect(preview()).resolves.toEqual({ completed: false, activityType: null })
  expect(material.dialog).toHaveBeenCalledWith(
    {
      title: 'Dinner',
      message: 'Venue',
      actions: [
        { id: 'cancel', title: 'Annuler', role: 'cancel' },
        { id: 'share', title: 'Partager' },
      ],
    },
    false,
    true
  )
  expect(material.shareText).toHaveBeenCalledTimes(2)
  await expect(preview()).resolves.toEqual({ completed: true, activityType: null })
  expect(material.shareText).toHaveBeenLastCalledWith('Dinner', 'Venue', [])
  for (const result of [
    { completed: false, activityType: null },
    { completed: true, activityType: 'app.reader/.Share' },
  ]) {
    material.shareText.mockResolvedValueOnce(result)
    await expect(getDirectShare(request)!()).resolves.toEqual(result)
  }
})
test('a pending Material response belongs to the choices shown even when the array is reused', async () => {
  const actions = [
    { id: 'cancel', title: 'Cancel', role: 'cancel' as const },
    { id: 'pay', title: 'Pay' },
  ]
  const pending = Promise.withResolvers<{
    action: string
    values: Record<string, string>
  }>()
  material.dialog = vi
    .fn()
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce({ action: 'pay', values: {} })
  const result = getWindowAlert({ title: 'Confirm', actions }, false)!()
  actions.reverse()
  expect(
    material.dialog.mock.calls[0][0].actions.map((item: { id: string }) => item.id)
  ).toEqual(['cancel', 'pay'])
  pending.resolve({ action: 'cancel', values: {} })
  await expect(result).resolves.toEqual({ action: 'cancel', values: {} })
  const next = getWindowAlert({ title: 'Confirm', actions }, false)!()
  actions[0].id = 'replace'
  actions.length = 0
  await expect(next).resolves.toEqual({ action: 'pay', values: {} })
})
test('Material accepts only enabled action identities present at launch', async () => {
  const actions = [
    { id: 'cancel', title: 'Cancel', role: 'cancel' as const },
    { id: 'pay', title: 'Pay', disabled: true },
  ]
  const result = (id: string) => ({ action: id, values: {} })
  material.dialog = vi
    .fn()
    .mockResolvedValueOnce(result('cancel'))
    .mockResolvedValueOnce(result('next'))
    .mockResolvedValueOnce(result('pay'))
  const present = getWindowAlert({ title: 'Confirm', actions }, true)!
  actions[0].id = 'replacement'
  await expect(present()).resolves.toEqual(result('cancel'))
  actions.push({ id: 'next', title: 'Next', disabled: false })
  for (let attempt = 0; attempt < 2; attempt++)
    await expect(present()).resolves.toEqual({ action: null, values: {} })
})
test('a partially linked Material module fails instead of presenting a JavaScript alert', () => {
  delete material.dialog
  expect(() =>
    getWindowAlert({ title: 'Confirm', actions: [{ id: 'save', title: 'Save' }] }, false)
  ).toThrow(/Alert.*android.*ThestralMaterial.dialog/)
})

test('the standalone Sheet inside an open Popover keeps its own content mounted', async () => {
  setupNativeSheet('android', ({ children }) => <>{children}</>)
  const presented = vi.fn()
  function Row() {
    const sheet = useSheetContext()
    useEffect(() => {
      presented(sheet.open)
    }, [sheet.open])
    return null
  }
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <PortalProvider shouldAddRootHost>
            <Popover native open anchorID="save">
              <Popover.Content aria-label="Save">
                <Sheet native open>
                  <Sheet.Container>
                    <Row />
                  </Sheet.Container>
                </Sheet>
              </Popover.Content>
            </Popover>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    expect(tree.root.findByType('MaterialDialogView' as never).props).toMatchObject({
      open: true,
      popoverBackground: -1,
    })
    expect(presented).toHaveBeenCalledWith(true)
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('an initially open Material dialog presents only after its React content has mounted', () => {
  const presentations: boolean[] = []
  const node = {}
  const attached = vi.fn()
  const mounted = vi.fn()
  function Host(props: FormSheetProps) {
    if (props.isOpen) expect(attached).toHaveBeenCalledWith(node)
    presentations.push(props.isOpen)
    return props.children
  }
  function Editor() {
    useEffect(mounted, [])
    return <NativeText>Amount</NativeText>
  }
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <MaterialSheet
        Host={Host}
        ref={attached}
        open={open}
        position={0}
        snapPoints={[{ type: 'percent', value: 50 }]}
        onPositionChange={vi.fn()}
        onOpenChange={vi.fn()}
        onDismiss={vi.fn()}
      >
        <Editor />
      </MaterialSheet>
    </ThestralUIProvider>
  )
  const app = render(scene(true), { createNodeMock: () => node })
  try {
    expect(presentations[0]).toBe(false)
    expect(presentations.at(-1)).toBe(true)
    app.rerender(scene(false))
    expect(presentations.at(-1)).toBe(false)
    app.rerender(scene(true))
    expect(presentations.at(-1)).toBe(true)
    expect(mounted).toHaveBeenCalledOnce()
  } finally {
    app.unmount()
  }
})

test('a dismissed Material editor releases its window and commits the new frame before reopening', () => {
  const presentations: boolean[] = []
  const dismiss = vi.fn()
  const mount = vi.fn()
  function Host(props: FormSheetProps) {
    useEffect(mount, [])
    presentations.push(props.isOpen)
    return props.children
  }
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <MaterialSheet
        Host={Host}
        unmountChildrenWhenHidden
        open={open}
        position={0}
        snapPoints={[{ type: 'percent', value: 80 }]}
        onPositionChange={vi.fn()}
        onOpenChange={vi.fn()}
        onDismiss={dismiss}
      >
        <NativeText>Filters</NativeText>
      </MaterialSheet>
    </ThestralUIProvider>
  )
  const app = render(scene(true), { createNodeMock: () => ({}) })
  const host = () => app.UNSAFE_root.findByType(Host).props
  try {
    expect(host().isOpen).toBe(true)
    app.rerender(scene(false))
    expect(host().isOpen).toBe(false)
    app.rerender(scene(true))
    act(() => host().onDidDisappear({}))
    expect(mount).toHaveBeenCalledOnce()
    expect(dismiss).not.toHaveBeenCalled()
    app.rerender(scene(false))
    act(() => host().onDidDisappear({}))
    expect(dismiss).toHaveBeenCalledOnce()
    expect(app.UNSAFE_root.findAllByType(Host)).toHaveLength(0)
    presentations.length = 0
    app.rerender(scene(true))
    expect(presentations[0]).toBe(false)
    expect(presentations.at(-1)).toBe(true)
    expect(mount).toHaveBeenCalledTimes(2)
  } finally {
    app.unmount()
  }
})

test.each([true, false])(
  'a hidden Material sheet completes a batched native close once (unmount: %s)',
  (unmount) => {
    const dismiss = vi.fn()
    const mount = vi.fn()
    const change = vi.fn()
    function Host(props: FormSheetProps) {
      useEffect(mount, [])
      return props.children
    }
    function Editor() {
      const [open, setOpen] = useState(true)
      return (
        <MaterialSheet
          Host={Host}
          unmountChildrenWhenHidden={unmount}
          open={open}
          position={0}
          snapPoints={[{ type: 'percent', value: 80 }]}
          onPositionChange={vi.fn()}
          onOpenChange={(next) => {
            change(next)
            setOpen(next)
          }}
          onDismiss={dismiss}
        >
          <NativeText>Filters</NativeText>
        </MaterialSheet>
      )
    }
    const app = render(
      <ThestralUIProvider config={config}>
        <Editor />
      </ThestralUIProvider>,
      { createNodeMock: () => ({}) }
    )
    try {
      const host = app.UNSAFE_root.findByType(Host).props
      expect(host.isOpen).toBe(true)
      // A swipe to STATE_HIDDEN skips the exit animation. Screens can send
      // the request and completion before React commits the closed prop.
      act(() => {
        host.onNativeDismiss({})
        host.onNativeDismiss({})
        host.onDidDisappear({})
      })
      expect(change).toHaveBeenCalledExactlyOnceWith(false)
      expect(dismiss).toHaveBeenCalledOnce()
      expect(mount).toHaveBeenCalledOnce()
      expect(app.UNSAFE_root.findAllByType(Host)).toHaveLength(unmount ? 0 : 1)
      if (!unmount) expect(app.UNSAFE_root.findByType(Host).props.isOpen).toBe(false)
    } finally {
      app.unmount()
    }
  }
)

test('a dismissed Material editor can reopen synchronously from its dismissal callback', () => {
  const presentations: boolean[] = []
  function Host(props: FormSheetProps) {
    presentations.push(props.isOpen)
    return props.children
  }
  function Editor() {
    const [open, setOpen] = useState(false)
    return (
      <>
        <NativeText onPress={() => setOpen(true)}>Open filters</NativeText>
        <MaterialSheet
          Host={Host}
          unmountChildrenWhenHidden
          open={open}
          position={0}
          snapPoints={[{ type: 'percent', value: 80 }]}
          onPositionChange={vi.fn()}
          onOpenChange={setOpen}
          onDismiss={() => setOpen(true)}
        >
          <NativeText>Filters</NativeText>
        </MaterialSheet>
      </>
    )
  }
  const app = render(
    <ThestralUIProvider config={config}>
      <Editor />
    </ThestralUIProvider>,
    { createNodeMock: () => ({}) }
  )
  const host = () => app.UNSAFE_root.findByType(Host).props
  try {
    expect(presentations).toHaveLength(0)
    const opener = app.UNSAFE_root.findByType(NativeText)
    expect(opener.props.children).toBe('Open filters')
    fireEvent.press(opener)
    expect(presentations[0]).toBe(false)
    expect(host().isOpen).toBe(true)
    act(() => host().onNativeDismiss({}))
    expect(host().isOpen).toBe(false)
    presentations.length = 0
    act(() => host().onDidDisappear({}))
    expect(presentations[0]).toBe(false)
    expect(host().isOpen).toBe(true)
  } finally {
    app.unmount()
  }
})

test('a new Material host uses the native width cap and collapsed inset until the dialog measures itself', () => {
  const native = { sheetLayout: { maxWidth: 640, addsNavigationInset: true } }
  vi.stubGlobal('expo', { modules: { ThestralMaterial: native } })
  function Host(props: FormSheetProps) {
    return props.children
  }
  const scene = (position: number) => (
    <ThestralUIProvider config={config}>
      <SafeAreaInsetsContext.Provider value={{ top: 49, right: 0, bottom: 24, left: 0 }}>
        <MaterialSheet
          Host={Host}
          open
          position={position}
          snapPoints={[
            { type: 'percent', value: 100 },
            { type: 'percent', value: 50 },
          ]}
          onPositionChange={vi.fn()}
          onOpenChange={vi.fn()}
          onDismiss={vi.fn()}
          aria-label="Editor"
        >
          <Text>Amount</Text>
        </MaterialSheet>
      </SafeAreaInsetsContext.Provider>
    </ThestralUIProvider>
  )
  const app = render(scene(1))
  const content = () =>
    app.UNSAFE_root.findByType('MaterialSheetFrame' as never).props.style
  try {
    expect(content()).toMatchObject({
      width: 412,
      height: 914 / 2 - 48,
      maxHeight: 914 / 2 - 48,
    })
    native.sheetLayout.maxWidth = 360
    app.rerender(scene(0))
    expect(content()).toMatchObject({ width: 360, maxHeight: 914 - 49 - 24 - 48 })
    act(() => app.UNSAFE_root.findByType(Host).props.onDidAppear())
    expect(content().width).toBeUndefined()
    expect(content().height).toBeUndefined()
    app.rerender(scene(1))
    expect(content().maxHeight).toBe(914 / 2 - 48)
    act(() =>
      app.UNSAFE_root.findByType('MaterialSheetBackdropAnchor' as any).props.onPeekInset({
        nativeEvent: { inset: 0 },
      })
    )
    expect(content().maxHeight).toBe(914 / 2 - 24 - 48)
  } finally {
    app.unmount()
    vi.unstubAllGlobals()
  }
})

test('Material dialogs hold the displayed field, destructive and disabled action identities', async () => {
  const result = { action: 'save', values: { trip: 'Edited' } }
  const dialog = vi.fn().mockResolvedValue(result)
  material.dialog = dialog
  try {
    const fields = [{ id: 'trip', value: 'Home' }]
    const actions = [
      { id: 'save', title: 'Save' },
      { id: 'remove', title: 'Delete', role: 'destructive' as const, disabled: true },
    ]
    const alert = getWindowAlert({ title: 'Edit', fields, actions }, true)!
    const sheet = getWindowAlert({ title: 'Options', actions }, false, 'actionSheet')!
    fields[0].value = 'Replaced'
    actions[0].id = 'remove'
    await expect(alert()).resolves.toEqual(result)
    expect(dialog).toHaveBeenCalledWith(
      {
        title: 'Edit',
        fields: [{ id: 'trip', value: 'Home' }],
        actions: [{ id: 'save', title: 'Save' }, actions[1]],
      },
      false,
      true
    )
    await sheet()
    expect(dialog).toHaveBeenCalledWith(
      { title: 'Options', actions: [{ id: 'save', title: 'Save' }, actions[1]] },
      true,
      false
    )
  } finally {
    vi.unstubAllGlobals()
  }
})

test('the default Android chooser receives the preview title and all text items', async () => {
  const shareText = vi.fn().mockResolvedValue({ completed: false, activityType: null })
  material.shareText = shareText
  try {
    await getDirectShare({
      title: 'Directions',
      items: [
        { type: 'text', value: 'Meet here' },
        { type: 'url', value: 'https://example.org/station' },
      ],
    })!()
    expect(shareText).toHaveBeenCalledExactlyOnceWith(
      'Directions',
      'Meet here\nhttps://example.org/station',
      []
    )
  } finally {
    vi.unstubAllGlobals()
  }
})

// Each fixture models a separate activity launch with its own native registry.
vi.mock(
  '../../packages/thestralui/dist/esm/setup/constants/index.native.js',
  async (load) => {
    const actual =
      await load<typeof import('../../packages/thestralui/src/setup/constants/index')>()
    return {
      ...actual,
      getNativeCapabilities: () => ({
        ...actual.getNativeCapabilities(),
        modules: (globalThis as any).expo?.modules ?? {},
      }),
    }
  }
)
