import { fireEvent, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, Text, ThestralUIProvider } from '@thestralui/core'
import { Popover } from '@thestralui/popover'
import { PortalProvider } from '@thestralui/portal'
import { setupNativeSheet, useSheetContext } from '@thestralui/sheet'
import { Alert, Share, Text as NativeText } from 'react-native'
import { SafeAreaInsetsContext } from '../sheet/src/useSafeAreaInsets.native'
import { getDirectShare, getWindowAlert } from '../glass/src/presentationHost.native'
import { createContext, useContext, useEffect, useState } from 'react'
import { act, create, type ReactTestInstance } from 'react-test-renderer'
import type { FormSheetProps } from 'react-native-screens/experimental'
import { expect, test, vi } from 'vitest'
import { MaterialSheet, supportsMaterialSheet } from '../sheet/src/materialSheet.native'
vi.mock('react-native', async (load) => {
  const native = await load<typeof import('react-native')>()
  return {
    ...native,
    Platform: { ...native.Platform, OS: 'android' },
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
