import { fireEvent, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, Text, ThestralUIProvider } from '@thestralui/core'
import { Popover } from '@thestralui/popover'
import { PortalProvider } from '@thestralui/portal'
import { setupNativeSheet, useSheetContext } from '@thestralui/sheet'
import { getTypography } from '@thestralui/web/typography'
import { Alert, Share, Text as NativeText } from 'react-native'
import { SafeAreaFrameContext } from 'react-native-safe-area-context'
import { SheetProvider } from '../sheet/src/SheetContext'
import { SheetScrollView } from '../sheet/src/SheetScrollView'
import { SafeAreaInsetsContext } from '../sheet/src/useSafeAreaInsets.native'
import { getDirectShare, getWindowAlert } from '../glass/src/presentationHost.native'
import { createContext, useContext, useEffect, useState } from 'react'
import { act, create, type ReactTestInstance } from 'react-test-renderer'
import type { FormSheetProps } from 'react-native-screens/experimental'
import { expect, test, vi } from 'vitest'
import { MaterialSheet, supportsMaterialSheet } from '../sheet/src/materialSheet.native'
const androidWindow = vi.hoisted(() => ({ isEdgeToEdge: false }))
vi.mock('react-native', async (load) => {
  const native = await load<typeof import('react-native')>()
  return {
    ...native,
    Platform: { ...native.Platform, OS: 'android' },
    DeviceInfo: { getConstants: () => androidWindow },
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

const config = createThestralUI(getDefaultThestralUIConfig('native'))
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
  function element(open: boolean) {
    return (
      <ThestralUIProvider config={config} defaultTheme="dark">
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
      tree = create(element(true))
    })
    expect(current.detents).toEqual([0.55, 0.92])
    expect(current.initialDetentIndex).toBe(0)
    expect(current.prefersGrabberVisible).toBe(true)
    expect(current.nativeContainerStyle?.backgroundColor).toBe(
      config.themes.dark.background.val
    )
    current.onDetentChanged!({ nativeEvent: { index: 1 } } as never)
    expect(onPositionChange).toHaveBeenCalledExactlyOnceWith(0)
    current.onNativeDismiss!({} as never)
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
    await act(async () => tree.update(element(false)))
    current.onDidDisappear!({} as never)
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(mounted).toHaveBeenCalledTimes(1)
    expect(
      supportsMaterialSheet({ snapPointsMode: 'mixed', snapPoints: ['fit', 100] })
    ).toBe(false)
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
    const measured = () =>
      tree.root.find(
        (node) =>
          typeof node.type === 'string' && node.props.accessibilityLabel === 'Filters'
      )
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
      app.UNSAFE_root.find(
        (n) => typeof n.type === 'string' && n.props.accessibilityLabel === 'Editor'
      ).props.style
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

test('a split Material peek leaves a full touch target between the header and fixed actions', async () => {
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
    app.UNSAFE_root.find(
      (n) => typeof n.type === 'string' && n.props.accessibilityLabel === 'Filters'
    ).props.style.maxHeight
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
    expect(Math.trunc(peek * 1155) - 126 - 147 - 192).toBeGreaterThanOrEqual(126)
    expect(peek * 1155).toBeLessThanOrEqual(593)
    expect(frame()).toBeCloseTo((peek * 1155) / scale - 48)
    expect(host().initialDetentIndex).toBe(0)
    measure(127)
    expect(host().detents).toEqual([peek, 1])
    expect(onLayout).toHaveBeenCalledTimes(3)
    // The footer can wrap again without a new window or font scale.
    measure(107)
    const wrapped = host().detents[0]
    expect(Math.trunc(wrapped * 1155) - Math.trunc(peek * 1155)).toBeGreaterThanOrEqual(
      19
    )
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
    expect(Math.trunc(host().detents[0] * 1155) - 577).toBeGreaterThanOrEqual(36)
    app.rerender(scene(1000))
    measure(0)
    expect(Math.trunc(host().detents[0] * 1000) - 500).toBeGreaterThanOrEqual(126)
    app.rerender(scene(1155, 1, false, 51))
    measure(90)
    expect(host().detents[0]).toBeGreaterThan(0.5)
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
    app.UNSAFE_root.find(
      (n) => typeof n.type === 'string' && n.props.accessibilityLabel === 'First editor'
    ).props.style.maxHeight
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
    expect(mounted).toHaveBeenCalledTimes(2)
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
    expect(supportsMaterialSheet(authored)).toBe(true)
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
    } = tree.root.find(
      (node) =>
        typeof node.type === 'string' && node.props.accessibilityLabel === 'Choose a list'
    )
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

test('Android opens confirmation and direct sharing in system windows above a sheet', async () => {
  const request = {
    title: 'Pay bill',
    actions: [
      { id: 'cancel', title: 'Cancel' },
      { id: 'authorize', title: 'Pay' },
    ],
  }
  const result = getWindowAlert(request, true)!()
  const [, , buttons] = vi.mocked(Alert.alert).mock.lastCall!
  buttons![1].onPress!()
  await expect(result).resolves.toEqual({ action: 'authorize', values: {} })
  const cancelled = getWindowAlert(request, true)!()
  vi.mocked(Alert.alert).mock.lastCall![3]!.onDismiss!()
  await expect(cancelled).resolves.toEqual({ action: null, values: {} })
  expect(getWindowAlert({ ...request, fields: [{ id: 'amount' }] }, true)).toBeUndefined()
  vi.mocked(Share.share).mockResolvedValue({
    action: Share.sharedAction,
    activityType: undefined,
  })
  const share = { direct: true, items: [{ type: 'text' as const, value: 'Venue' }] }
  await expect(getDirectShare(share)!()).resolves.toEqual({
    completed: true,
    activityType: null,
  })
  expect(Share.share).toHaveBeenCalledOnce()
  expect(getDirectShare({ ...share, direct: false })).toBeUndefined()
})

test('the installed Material dialog receives the active appearance and maps the chosen action', async () => {
  const alert = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(null)
  vi.stubGlobal('expo', { modules: { ThestralMaterial: { alert } } })
  try {
    const present = getWindowAlert(
      {
        title: 'Confirm',
        actions: [
          { id: 'cancel', title: 'Cancel', role: 'cancel' },
          { id: 'pay', title: 'Pay' },
        ],
      },
      false,
      '#5b3fff'
    )!
    await expect(present()).resolves.toEqual({ action: 'pay', values: {} })
    expect(alert).toHaveBeenCalledWith(
      'Confirm',
      null,
      ['Cancel', 'Pay'],
      0,
      false,
      '#5b3fff'
    )
    await expect(present()).resolves.toEqual({ action: null, values: {} })
  } finally {
    vi.unstubAllGlobals()
  }
})

test('a pending Material response belongs to the choices shown, even if the caller reuses its array', async () => {
  let choose!: (index: number) => void
  const alert = vi.fn(
    () =>
      new Promise<number>((resolve) => {
        choose = resolve
      })
  )
  vi.stubGlobal('expo', { modules: { ThestralMaterial: { alert } } })
  try {
    const actions = [
      { id: 'cancel', title: 'Cancel', role: 'cancel' as const },
      { id: 'pay', title: 'Pay' },
    ]
    const result = getWindowAlert({ title: 'Confirm', actions }, false)!()
    expect(alert).toHaveBeenCalledWith('Confirm', null, ['Cancel', 'Pay'], 0, false, null)
    actions.reverse()
    choose(0)
    await expect(result).resolves.toEqual({ action: 'cancel', values: {} })

    const next = getWindowAlert({ title: 'Confirm', actions }, false)!()
    actions[0].id = 'replace'
    actions.length = 0
    choose(0)
    await expect(next).resolves.toEqual({ action: 'pay', values: {} })
  } finally {
    vi.unstubAllGlobals()
  }
})

test('a themed Material alert resolves only positions present at launch', async () => {
  const themedAlert = vi.fn().mockResolvedValueOnce(0).mockResolvedValueOnce(2)
  vi.stubGlobal('expo', { modules: { ThestralMaterial: { themedAlert } } })
  try {
    const actions = [
      { id: 'cancel', title: 'Cancel', role: 'cancel' as const },
      { id: 'pay', title: 'Pay' },
    ]
    const present = getWindowAlert({ title: 'Confirm', actions }, true, undefined, {
      title: getTypography('title'),
      body: getTypography('body'),
      label: getTypography('label'),
    })!
    const result = present()
    actions[0].id = 'replace'
    await expect(result).resolves.toEqual({ action: 'cancel', values: {} })

    const invalid = present()
    actions.push({ id: 'next', title: 'Next' })
    await expect(invalid).resolves.toEqual({ action: null, values: {} })
  } finally {
    vi.unstubAllGlobals()
  }
})

test('the Android system fallback binds each displayed button to its original action', async () => {
  const action = { id: 'cancel', title: 'Cancel', role: 'cancel' as const }
  const result = getWindowAlert({ title: 'Confirm', actions: [action] }, false)!()
  const [, , buttons] = vi.mocked(Alert.alert).mock.lastCall!
  action.id = 'pay'
  buttons![0].onPress!()
  await expect(result).resolves.toEqual({ action: 'cancel', values: {} })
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
                <Row />
              </Popover.Content>
            </Popover>
          </PortalProvider>
        </ThestralUIProvider>
      )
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
    app.UNSAFE_root.find(
      (n) => typeof n.type === 'string' && n.props.accessibilityLabel === 'Editor'
    ).props.style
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
    expect(content().maxHeight).toBe(914 / 2 - 24 - 48)
  } finally {
    app.unmount()
    vi.unstubAllGlobals()
  }
})
