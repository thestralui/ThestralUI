import './configure'
import {
  createTabRouter,
  materialSelection,
  type ExpoTabHosts,
} from '@thestralui/private-ui/expo-tabs'
import { screenHosts } from '@thestralui/react-native-screens/navigation'
import { Module } from 'node:module'
import {
  TabRouter,
  type TabNavigationState,
} from 'expo-router/build/react-navigation/routers/TabRouter'
import type { ParamListBase } from 'expo-router/build/react-navigation/routers/types'
import type {
  ControlPlatform,
  NativeControl,
} from '../../../packages/thestralui/src/setup/constants/controlCapabilities'
import { TypographyProvider } from 'thestralui/styling'
import { act, createElement, useContext, useState, type PropsWithChildren } from 'react'
import { normalizeColor } from 'thestralui/styling'
import TestRenderer from 'react-test-renderer'
import { beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { SafeAreaInsetsContext } from '../../../packages/ui/src/components/navigation/navigation-stack/navigation-safe-area'
import { scrollViewportForOverlay } from '../../../packages/ui/src/components/navigation/navigation-stack/navigation-scroll'
import {
  NavigationScrollContent,
  NavigationScreenProvider,
  NavigationScrollBottomInset,
  NavigationSidebar,
  NavigationSplitView,
  NavigationTabs,
  useNavigationStatusBarBackground,
  type NavigationTab,
} from '../../../packages/ui/src/components/navigation/navigation-tabs/tabs.js'
import * as Native from '../../../packages/ui/src/components/navigation/navigation-tabs/tabs.native'

const state = vi.hoisted(() => ({
  system: true,
  bottomAccessory: false,
  width: 390,
  fontScale: 1,
  pad: false,
  os: 'ios' as ControlPlatform,
  dark: false,
}))
vi.mock('../../../packages/ui/src/runtime/ports/control-mode', async (load) => {
  const api =
    await load<typeof import('../../../packages/ui/src/runtime/ports/control-mode')>()
  const getNativeCapabilities = () => ({
    ...api.getNativeCapabilities(),
    platform: state.os,
    liquidGlassActive: state.bottomAccessory,
  })
  return {
    ...api,
    getNativeCapabilities,
    resolveControl: (name: NativeControl) =>
      api.resolveControl(name, getNativeCapabilities()),
  }
})
vi.mock('../../../packages/ui/src/styling/ports/native-controls', async (load) => {
  const actual =
    await load<typeof import('../../../packages/ui/src/styling/ports/native-controls')>()
  const { resolveControl, controlCapabilities } = await vi.importActual<
    typeof import('../../../packages/thestralui/src/setup/constants/controlCapabilities')
  >('../../../packages/thestralui/src/setup/constants/controlCapabilities')
  return {
    ...actual,
    controlHost: (name: NativeControl, view?: string) => {
      const entry = resolveControl(name, controlCapabilities(state.os, 26))
      const host = 'view' in entry ? entry.view : undefined
      return view ?? (host === 'MaterialNavigationView' ? 'section' : host)
    },
  }
})
vi.mock(
  '../../../packages/ui/src/components/navigation/navigation-stack/navigation-primitives',
  () => ({
    Platform: {
      get OS() {
        return state.os
      },
      get isPad() {
        return state.pad
      },
    },
    I18nManager: { isRTL: false },
    useWindowDimensions: () => ({ width: state.width, fontScale: state.fontScale }),
    StyleSheet: { create: (styles: object) => styles },
    View: 'view',
    Text: 'text',
    Pressable: 'pressable',
    ScrollView: 'scroll-view',
  })
)
// The controlled Platform mock exercises the web branch in each renderer project.
vi.mock('../../../packages/ui/src/runtime/ports/navigation-shortcut', async (load) => ({
  ...(await load<typeof import('@thestralui/ui/runtime/ports/navigation-shortcut')>()),
  ...(await vi.importActual<typeof import('@thestralui/web/input/navigation-shortcut')>(
    '@thestralui/web/input/navigation-shortcut'
  )),
}))
vi.mock(
  '../../../packages/ui/src/components/navigation/navigation-stack/navigation-safe-area',
  async () => {
    const { createContext, createElement } = await import('react')
    const SafeAreaInsetsContext = createContext({ top: 0, left: 0, right: 0, bottom: 24 })
    return {
      SafeAreaInsetsContext,
      SafeAreaProvider: ({ children, ...props }: PropsWithChildren) =>
        createElement(
          'safe-provider',
          props,
          <SafeAreaInsetsContext.Provider
            value={{ top: 0, left: 4, right: 6, bottom: 48 }}
          >
            {children}
          </SafeAreaInsetsContext.Provider>
        ),
      SafeAreaView: 'safe-view',
    }
  }
)
vi.mock(
  '../../../packages/ui/src/components/navigation/navigation-stack/use-native-navigation-theme',
  () => ({
    useNativeNavigationTheme: () => ({
      surfaces: { hover: '#eee', press: '#ddd', selected: '#eee' },
      theme: {
        dark: state.dark,
        fonts: {
          bold: {},
          medium: { fontFamily: 'System' },
          heavy: { fontFamily: 'System' },
        },
        colors: {
          primary: 'navy',
          text: state.dark ? 'white' : 'black',
          card: state.dark ? 'black' : 'white',
          border: 'silver',
          inactive: state.dark ? '#a4a1a8' : '#6a6872',
        },
      },
    }),
  })
)
const router = {
  Tabs: Object.assign(({ children }: PropsWithChildren) => <>{children}</>, {
    Screen: (props: { name: string }) => createElement('address', props),
  }),
  NativeTabs: Object.assign((props: PropsWithChildren) => <section {...props} />, {
    BottomAccessory: (props: PropsWithChildren) => <footer {...props} />,
    Trigger: Object.assign((props: PropsWithChildren) => <article {...props} />, {
      Label: (props: PropsWithChildren) => <label {...props} />,
      Icon: (props: { sf: unknown }) => createElement('i', props),
      Badge: (props: PropsWithChildren) => <sup {...props} />,
    }),
  }),
}
const tabAdapter = createTabRouter(router)
// The screen integration loads optional hosts lazily with require(), outside
// Vitest's ESM mock registry. Restore the worker's original module after the suite.
beforeAll(() => {
  const path = require.resolve('react-native-screens/experimental')
  const previous = require.cache[path]
  const screens = new Module(path)
  screens.exports = { SafeAreaView: 'section', Split: {}, ScrollViewMarker: 'figure' }
  screens.loaded = true
  require.cache[path] = screens
  return () => {
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})
vi.mock(
  '../../../packages/ui/src/components/navigation/navigation-tabs/tab-hosts.native',
  () => ({
    SystemSplitContent: (props: PropsWithChildren) => <summary {...props} />,
    SystemScrollContent: (props: PropsWithChildren) => <figure {...props} />,
    getTabHosts: () =>
      state.system
        ? {
            bottomAccessory: state.bottomAccessory,
            split: { Host: 'main', Column: 'aside' },
          }
        : undefined,
  })
)

const items: readonly NavigationTab[] = [
  {
    name: 'home',
    label: 'Home',
    symbol: 'house',
    selectedSymbol: 'house.fill',
    badge: 0,
    testID: 'tab-home',
  },
  { name: 'search', label: 'Find places', role: 'search', accessibilityLabel: 'Search' },
] as const
const render = async (node: React.ReactElement) => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(node)
  })
  return tree
}

test('a floating notice leaves the iOS scroll marker full-height and releases its inset on dismissal', async () => {
  const { SystemScrollContent } = await vi.importActual<
    typeof import('../../../packages/ui/src/components/navigation/navigation-tabs/tab-hosts.native')
  >('../../../packages/ui/src/components/navigation/navigation-tabs/tab-hosts.native')
  const scroll = <article />
  const screen = (height: number) => (
    <NavigationScreenProvider value={screenHosts}>
      <SystemScrollContent minimumBottomInset={height}>{scroll}</SystemScrollContent>
    </NavigationScreenProvider>
  )
  const tree = await render(screen(148))
  try {
    expect(tree.root.findByType('figure').props.style).toEqual({ flex: 1 })
    expect(tree.root.findByType('article').props.contentInset).toEqual({ bottom: 148 })
    await act(async () => tree.update(screen(0)))
    expect(tree.root.findByType('article').props.contentInset).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('native scroll clearance preserves author insets and counts the automatic tab inset once', () => {
  const props = {
    contentInset: { top: 20, bottom: 12 },
    scrollIndicatorInsets: { right: 6 },
  }
  expect(scrollViewportForOverlay(props, 148, 80)).toEqual({
    markerStyle: { flex: 1 },
    scrollProps: {
      contentInset: { top: 20, bottom: 68 },
      scrollIndicatorInsets: { right: 6, bottom: 68 },
    },
  })
  expect(
    scrollViewportForOverlay(
      { ...props, automaticallyAdjustsScrollIndicatorInsets: false },
      80,
      80
    ).scrollProps
  ).toEqual({
    contentInset: { top: 20, bottom: 12 },
    scrollIndicatorInsets: { right: 6, bottom: 80 },
  })
  expect(scrollViewportForOverlay(props, 335, 0, 335)).toEqual({
    markerStyle: { flex: 1, marginBottom: 335 },
  })
  expect(scrollViewportForOverlay(props, 405, 0, 335)).toEqual({
    markerStyle: { flex: 1, marginBottom: 335 },
    scrollProps: {
      contentInset: { top: 20, bottom: 70 },
      scrollIndicatorInsets: { right: 6, bottom: 70 },
    },
  })
})
beforeEach(() => {
  Object.assign(state, {
    system: true,
    bottomAccessory: false,
    width: 390,
    fontScale: 1,
    pad: false,
    os: 'ios',
    dark: false,
  })
})

test('system tabs preserve native gestures and pass local direction, icons, badges and search role', async () => {
  state.bottomAccessory = true
  const tree = await render(
    <Native.NavigationTabs
      router={tabAdapter}
      items={items}
      direction="rtl"
      minimizeBehavior="onScrollDown"
    />
  )
  expect(tree.root.findByType('section').props).toMatchObject({
    hidden: false,
    minimizeBehavior: 'onScrollDown',
    unstable_nativeProps: { direction: 'rtl' },
  })
  expect(tree.root.findByType(router.NativeTabs).props.labelStyle).toBeUndefined()
  expect(tree.root.findByType(router.NativeTabs).props.tintColor).toBeUndefined()
  const [home, search] = tree.root.findAllByType('article')
  expect(home.props).toMatchObject({ testID: 'tab-home', accessibilityLabel: 'Home' })
  expect(home.props.unstable_nativeProps.ios).toStrictEqual({
    standardAppearance: undefined,
    scrollEdgeAppearance: undefined,
  })
  expect(home.props.disableScrollToTop).not.toBe(true)
  expect(home.props.disablePopToTop).not.toBe(true)
  expect(home.findByType('i').props.sf).toEqual({
    default: 'house',
    selected: 'house.fill',
  })
  expect(home.findByType('sup').children).toEqual(['0'])
  expect(search.props).toMatchObject({
    unstable_nativeProps: {
      ios: { role: 'search', systemItem: 'search', automaticallyActivatesSearch: true },
    },
    accessibilityLabel: 'Search',
  })
  expect(search.props.role).toBeUndefined()

  // Recreating a pair of router hosts must preserve the native navigator.
  const navigator = tree.root.findByType(router.NativeTabs)
  await act(async () =>
    tree.update(
      <Native.NavigationTabs
        router={createTabRouter({ ...router })}
        items={items}
        direction="rtl"
      />
    )
  )
  expect(tree.root.findByType(router.NativeTabs)).toBe(navigator)
  const [hostedHome, hostedSearch] = tree.root.findAllByType('article')
  expect(hostedHome.props.testID).toBe('tab-home')
  expect(hostedHome.findByType('sup').children).toEqual(['0'])
  expect(hostedSearch.props.accessibilityLabel).toBe('Search')
  await act(async () => tree.unmount())
})

test('lazy system tabs defer unvisited scenes without removing their destinations', async () => {
  const mounted: string[] = []
  const options = { routeNames: ['home', 'search'], routeGetIdList: {} }
  const model = TabRouter({})
  let state: TabNavigationState<ParamListBase> = {
    key: 'tabs',
    routeKeySeq: 1,
    stale: false,
    index: 0,
    routeNames: options.routeNames,
    routes: [{ key: 'search-0', name: 'search' }],
  }
  function dispatch(type: 'PRELOAD' | 'JUMP_TO', name: string) {
    const next = model.getStateForAction(state, { type, payload: { name } }, options)
    if (!next || typeof next === 'string') throw new Error('Expected a tab action')
    state = next.state
  }
  function Scene({ name }: { name: string }) {
    useState(() => mounted.push(name))
    return <div>{name}</div>
  }
  const NativeTabs = Object.assign(
    ({ children, screenLayout }: React.ComponentProps<ExpoTabHosts['NativeTabs']>) => (
      <>
        {children}
        {state.routes.map((route) => {
          const scene = <Scene key={route.key} name={route.name} />
          return screenLayout ? screenLayout({ route, children: scene }) : scene
        })}
      </>
    ),
    { Trigger: router.NativeTabs.Trigger }
  )
  const adapter = createTabRouter({ ...router, NativeTabs })
  const screen = (lazy?: boolean) => (
    <Native.NavigationTabs router={adapter} items={items} lazy={lazy} />
  )
  dispatch('PRELOAD', 'home')
  const eager = await render(screen())
  expect(mounted).toEqual(['search', 'home'])
  await act(async () => eager.unmount())
  mounted.length = 0
  const tree = await render(screen(true))
  expect(tree.root.findAllByType('article')).toHaveLength(2)
  expect(mounted).toEqual(['search'])
  dispatch('JUMP_TO', 'home')
  await act(async () => tree.update(screen(true)))
  expect(mounted).toEqual(['search', 'home'])
  dispatch('JUMP_TO', 'search')
  await act(async () => tree.update(screen(true)))
  expect(tree.root.findAllByType(Scene)).toHaveLength(2)
  expect(mounted).toEqual(['search', 'home'])
  await act(async () => tree.unmount())
})

test('the iOS tab accessory stays inside the native host and is hidden in compatibility mode', async () => {
  const screen = () => (
    <Native.NavigationTabs router={tabAdapter} items={items} accessory={<aside />} />
  )
  const tree = await render(screen())
  expect(tree.root.findAllByType('aside')).toHaveLength(0)
  expect(tree.root.findAllByType('footer')).toHaveLength(0)
  state.bottomAccessory = true
  await act(async () => tree.update(screen()))
  expect(tree.root.findByType('footer').findByType('aside')).toBeDefined()
  await act(async () => tree.unmount())
})

test('a caller can supply the accent of the system tab capsule', async () => {
  const tree = await render(
    <Native.NavigationTabs
      router={tabAdapter}
      items={items}
      selectedTintColor="#ffffff"
    />
  )
  expect(tree.root.findByType('section').props.tintColor).toBe('#ffffff')
  const [home] = tree.root.findAllByType('article')
  expect(home.props.unstable_nativeProps.ios).not.toHaveProperty('standardAppearance')
  expect(home.props.unstable_nativeProps.ios).not.toHaveProperty('scrollEdgeAppearance')
  await act(async () => tree.unmount())
})

test('the icon-only header retains each native destination and its spoken label', async () => {
  const tree = await render(
    <Native.NavigationTabs
      router={tabAdapter}
      items={items}
      iconOnly
      minimizeBehavior="never"
    />
  )
  const triggers = tree.root.findAllByType('article')
  expect(triggers.map((node) => node.props.accessibilityLabel)).toEqual(
    items.map((item) => item.accessibilityLabel ?? item.label)
  )
  expect(tree.root.findAllByProps({ hidden: true }).length).toBeGreaterThanOrEqual(
    items.length
  )
  await act(async () => tree.unmount())
})

test('iPad delegates its columns to the system and restores tabs at compact widths', async () => {
  Object.assign(state, { pad: true, width: 1024 })
  const screen = () => (
    <Native.NavigationSplitView sidebar="Sidebar" direction="rtl">
      <Native.NavigationTabs router={tabAdapter} items={items} />
    </Native.NavigationSplitView>
  )
  const tree = await render(screen())
  expect(tree.root.findByType('main').props).toMatchObject({
    preferredDisplayMode: 'oneBesideSecondary',
    primaryEdge: 'trailing',
  })
  expect(tree.root.findAllByType('aside')).toHaveLength(2)
  expect(tree.root.findByType('summary').findByType('section')).toBeDefined()
  expect(
    tree.root.findByType('summary').findByType('safe-provider' as never).props.style
      .direction
  ).toBe('rtl')
  expect(tree.root.findByType('section').props.hidden).toBe(true)
  state.width = 520
  await act(async () => tree.update(screen()))
  expect(tree.root.findByType('main').props.preferredDisplayMode).toBe('secondaryOnly')
  expect(tree.root.findByType('section').props.hidden).toBe(false)
  await act(async () => tree.unmount())
})

test('the companion occupies reserved space in the compact drawn tab row', async () => {
  Object.assign(state, { system: false, os: 'android' })
  const Tabs = Object.assign((props: PropsWithChildren) => <section {...props} />, {
    Screen: router.Tabs.Screen,
  })
  const tree = await render(
    <NavigationTabs
      router={createTabRouter({ ...router, Tabs })}
      items={items}
      direction="rtl"
      accessory={<aside />}
    />
  )
  const bar = tree.root.findByType('section').props.screenOptions.tabBarStyle.at(-1)
  expect(bar.paddingLeft).toBe(64)
  const slot = tree.root.findByType('aside').parent!
  expect(slot.props.style).toMatchObject({ position: 'absolute', left: 8, bottom: 40 })
  expect(slot.props.style.bottom + 48).toBeLessThanOrEqual(bar.height)

  await act(async () =>
    tree.update(<NavigationTabs router={createTabRouter({ ...router })} items={items} />)
  )
  const routes = tree.root.findAllByType('address')
  expect(routes.map((route) => route.props.name)).toEqual(['home', 'search'])
  expect(routes[0].props.options.tabBarButtonTestID).toBe('tab-home')
  expect(routes[1].props.options.tabBarAccessibilityLabel).toBe('Search')
  await act(async () => tree.unmount())
})

test('switching a retained Android tab preserves reader focus and publishes only selection', async () => {
  Object.assign(state, { system: false, os: 'android' })
  const tree = await render(<NavigationTabs router={tabAdapter} items={items} />)
  const makeTab = tree.root.findAllByType('address')[0].props.options.tabBarButton
  const host = { focus: vi.fn(), requestAccessibilityFocus: vi.fn() }
  const screen = (active: boolean) =>
    makeTab({ role: 'tab', children: 'Home', 'aria-selected': active })
  let tab!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tab = TestRenderer.create(screen(true), { createNodeMock: () => host })
  })
  const updateTab = (selected: boolean) => act(async () => tab.update(screen(selected)))
  for (const selected of [false, true, true, false]) {
    await updateTab(selected)
    const button = tab.root.findByType('pressable' as never)
    expect(button.props.accessibilityState.selected).toBe(selected)
    expect(host.focus).not.toHaveBeenCalled()
    expect(host.requestAccessibilityFocus).not.toHaveBeenCalled()
  }
  await act(async () => {
    tab.unmount()
    tree.unmount()
  })
})

test('only compact web receives a requested centered capsule and separated peer targets', async () => {
  Object.assign(state, { system: false, os: 'web', width: 393 })
  const renderTabs = () => (
    <NavigationTabs router={tabAdapter} items={items} compactWebCapsule />
  )
  const tree = await render(renderTabs())
  const bar = () =>
    tree.root.findByType(router.Tabs).props.screenOptions.tabBarStyle.at(-1)
  expect(bar()).toMatchObject({
    width: items.length * 78 + 4,
    alignSelf: 'center',
    borderRadius: 32,
  })
  const trigger = tree.root.findAll((node) => (node.type as unknown) === 'address')[0]
    .props.options.tabBarButton
  expect(
    trigger({ children: 'Home', 'aria-selected': true }).props.style.at(-1)
  ).toMatchObject({
    marginLeft: 1,
    marginRight: 1,
    paddingLeft: 2,
    paddingRight: 2,
    borderRadius: 26,
  })
  Object.assign(state, { width: 834 })
  await act(async () => tree.update(renderTabs()))
  expect(bar().borderRadius).toBeUndefined()
  Object.assign(state, { width: 393, os: 'android' })
  await act(async () => tree.update(renderTabs()))
  expect(bar().borderRadius).toBeUndefined()
  await act(async () => tree.unmount())
})

test('drawn tabs and sidebar retain labels, badges and route selection', async () => {
  Object.assign(state, { system: false, width: 1024 })
  const onSelect = vi.fn()
  const sidebar = <NavigationSidebar items={items} selected="home" onSelect={onSelect} />
  const tree = await render(
    <NavigationSplitView sidebar={sidebar}>
      <NavigationTabs router={tabAdapter} items={items} />
    </NavigationSplitView>
  )
  const pressables = tree.root.findAll((node) => (node.type as unknown) === 'pressable')
  expect(pressables[0].props.accessibilityState.selected).toBe(true)
  pressables[1].props.onPress()
  expect(onSelect).toHaveBeenCalledWith('search')
  const routes = tree.root.findAll((node) => (node.type as unknown) === 'address')
  expect(routes[0].props.options).toMatchObject({
    tabBarBadge: 0,
    tabBarButtonTestID: 'tab-home',
  })
  expect(routes[1].props.options.tabBarAccessibilityLabel).toBe('Search')
  await act(async () => tree.unmount())
})

test('Android exposes the sidebar title once before the selected destination', async () => {
  Object.assign(state, { system: false, os: 'android', width: 1280 })
  const onSelect = vi.fn()
  const tree = await render(
    <NavigationSidebar
      testID="rail"
      title="Library"
      items={items}
      selected="home"
      onSelect={onSelect}
    />
  )
  try {
    const rail = tree.root.findByType('scroll-view' as never)
    expect(rail.props.testID).toBe('rail')
    expect(rail.props.accessibilityLabel).toBeUndefined()
    expect(rail.props.importantForAccessibility).not.toBe('no-hide-descendants')
    const heading = rail.findByProps({ accessibilityRole: 'header' })
    expect(heading.children).toEqual(['Library'])
    const actions = rail.findAllByType('pressable' as never)
    expect(actions.map((row) => row.props.accessibilityLabel)).toEqual(['Home', 'Search'])
    expect(actions[0].props.accessibilityState.selected).toBe(true)
    actions[1].props.onPress()
    expect(onSelect).toHaveBeenCalledWith('search')
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android clips the keyboard highlight and ripple to each sidebar row', async () => {
  Object.assign(state, { system: false, os: 'android', width: 1280 })
  const tree = await render(
    <NavigationSidebar items={items} selected="home" onSelect={vi.fn()} />
  )
  try {
    for (const row of tree.root.findAllByType('pressable' as never)) {
      await act(async () => row.props.onFocus())
      const style = Object.assign({}, ...row.props.style({ pressed: false }).flat())
      expect(style.borderColor).toBe('black')
      expect(style.borderRadius).toBeGreaterThan(0)
      expect(row.parent?.props).toMatchObject({
        collapsable: false,
        style: { borderRadius: style.borderRadius, overflow: 'hidden' },
      })
      await act(async () => row.props.onBlur())
    }
  } finally {
    await act(async () => tree.unmount())
  }
})

test('requires an enabled native build before mounting optional split and scroll hosts', async () => {
  Object.assign(state, { pad: true, width: 1024 })
  const screen = (enabled: boolean) => (
    <Native.NavigationSplitView sidebar="Sidebar" nativeSplitEnabled={enabled}>
      <Native.NavigationScrollContent>
        <div />
      </Native.NavigationScrollContent>
    </Native.NavigationSplitView>
  )
  const tree = await render(screen(false))
  expect(tree.root.findAllByType('main')).toHaveLength(0)
  expect(tree.root.findAllByType('figure')).toHaveLength(0)
  expect(tree.root.findByType('div')).toBeDefined()
  await act(async () => tree.update(screen(true)))
  expect(tree.root.findByType('main')).toBeDefined()
  expect(tree.root.findByType('figure').findByType('div')).toBeDefined()
  await act(async () => tree.unmount())
})

const device = vi.hoisted(() => ({ OS: 'ios', Version: '18.6' as string | number }))
vi.mock('thestralui/glass', () => ({
  isSystemGlassPlatform: () =>
    (globalThis as any).expo?.modules?.ThestralGlass?.liquidGlassActive === true,
}))
vi.mock('react-native', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-native')>()),
  Platform: device,
}))

test('UIKit tabs keep the classic bar and offer a bottom accessory only when Liquid Glass is active', async () => {
  const { getTabHosts } = await vi.importActual<
    typeof import('../../../packages/ui/src/components/navigation/navigation-tabs/tab-hosts.native')
  >('../../../packages/ui/src/components/navigation/navigation-tabs/tab-hosts.native')
  device.OS = 'ios'
  device.Version = '18.6'
  expect(getTabHosts()).toMatchObject({ bottomAccessory: false })
  device.Version = '26.2'
  try {
    for (const active of [false, true]) {
      state.bottomAccessory = active
      expect(getTabHosts()).toMatchObject({ bottomAccessory: active })
    }
  } finally {
    vi.unstubAllGlobals()
  }
  device.OS = 'android'
  state.os = 'android'
  device.Version = 36
  expect(getTabHosts()).toBeUndefined()
})

test('system detail follows the split column’s horizontal safe areas as the sidebar moves', async () => {
  const { SystemSplitContent } = await vi.importActual<
    typeof import('../../../packages/ui/src/components/navigation/navigation-tabs/tab-hosts.native')
  >('../../../packages/ui/src/components/navigation/navigation-tabs/tab-hosts.native')
  const tree = await render(
    <NavigationScreenProvider value={screenHosts}>
      <SystemSplitContent>
        <div />
      </SystemSplitContent>
    </NavigationScreenProvider>
  )
  expect(tree.root.findByType('section').props.edges).toEqual({ left: true, right: true })
  expect(tree.root.findByType('section').props.style.direction).toBe('ltr')
  expect(tree.root.findByType('view' as never).props.style.direction).toBe('ltr')
  await act(async () => tree.unmount())
})

test('a browser sidebar uses route URLs, allows opening in a new tab and owns the search shortcut', async () => {
  Object.assign(state, { system: false, width: 1440, os: 'web' })
  const links = items.map((item) => ({ ...item, href: '/' + item.name }))
  const onSelect = vi.fn()
  const tree = await render(
    <NavigationSidebar
      items={links}
      selected="home"
      title="Library"
      onSelect={onSelect}
    />
  )
  const home = tree.root.findAllByType('pressable' as never)[0]
  expect(home.props).toMatchObject({
    href: '/home',
    accessibilityRole: 'link',
    'aria-current': 'page',
  })
  expect(Object.assign({}, ...home.props.style({ pressed: false }).flat())).toMatchObject(
    { color: 'black', textDecorationLine: 'none' }
  )
  const preventDefault = vi.fn()
  home.props.onPress({ button: 0, metaKey: true, preventDefault })
  expect(preventDefault).not.toHaveBeenCalled()
  expect(onSelect).not.toHaveBeenCalled()
  home.props.onPress({ button: 0, preventDefault })
  expect(preventDefault).toHaveBeenCalledOnce()
  expect(onSelect).toHaveBeenLastCalledWith('home')
  const shortcut = () =>
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, cancelable: true })
    )
  expect(shortcut()).toBe(false)
  expect(onSelect).toHaveBeenLastCalledWith('search')
  await act(async () => tree.unmount())
  expect(shortcut()).toBe(true)
})

test('tablet web uses navigation above the route while desktop uses a divided sidebar', async () => {
  Object.assign(state, { system: false, width: 834, os: 'web' })
  const layout = (direction: 'ltr' | 'rtl' = 'ltr') => (
    <NavigationSplitView
      direction={direction}
      sidebar={<NavigationSidebar title="Library" items={items} onSelect={vi.fn()} />}
    >
      <div />
    </NavigationSplitView>
  )
  const tree = await render(layout())
  const bounds = () => {
    const surface = tree.root
      .findAllByType('view' as never)
      .find((node) =>
        node.props.style
          ?.flat?.()
          .some((part: { borderTopWidth?: number }) => part?.borderTopWidth === 0)
      )
    expect(surface).toBeDefined()
    return Object.assign({}, ...surface!.props.style)
  }
  expect(tree.root.findByType('scroll-view' as never).props.horizontal).toBe(true)
  expect(bounds()).toMatchObject({
    borderBottomWidth: 1,
    borderRightWidth: 0,
    borderLeftWidth: 0,
  })
  state.width = 1440
  await act(async () => tree.update(layout()))
  expect(tree.root.findByType('scroll-view' as never).props.horizontal).toBe(false)
  expect(bounds()).toMatchObject({
    borderBottomWidth: 0,
    borderRightWidth: 1,
    borderLeftWidth: 0,
  })
  await act(async () => tree.update(layout('rtl')))
  expect(bounds()).toMatchObject({
    borderBottomWidth: 0,
    borderRightWidth: 0,
    borderLeftWidth: 1,
  })
  await act(async () => tree.unmount())
})

test('a compact Android navigation bar includes the gesture inset and a selected icon indicator', async () => {
  Object.assign(state, { system: false, os: 'android' })
  const controls = items.map((item) => ({ ...item, renderIcon: () => <i /> }))
  const tree = await render(<NavigationTabs router={tabAdapter} items={controls} />)
  const options = tree.root.findByType(router.Tabs).props.screenOptions
  expect(options.tabBarStyle.flat()).toContainEqual(
    expect.objectContaining({ height: 104 })
  )
  const tab = tree.root.findAllByType('address')[0].props.options
  const icon = (focused: boolean) =>
    tab.tabBarIcon({ focused, color: 'white', size: 24 }).props.style.flat()
  expect(icon(true)).toContainEqual(
    expect.objectContaining({ width: 58, borderRadius: 16 })
  )
  expect(icon(true).at(-1).backgroundColor).not.toBe(icon(false).at(-1).backgroundColor)
  await act(async () => tree.unmount())
})

test('Android reserves the entire indicator and a caption gap for Arabic marks', async () => {
  Object.assign(state, { system: false, os: 'android' })
  const movies = { name: 'movies', label: 'أفلام', renderIcon: () => <i /> }
  const tree = await render(
    <TypographyProvider platform="android" language="ar">
      <NavigationTabs router={tabAdapter} items={[movies]} direction="rtl" />
    </TypographyProvider>
  )
  const options = tree.root.findByType(router.Tabs).props.screenOptions
  const tab = tree.root.findByType('address').props.options
  const icon = tab.tabBarIcon({ focused: true, color: 'white', size: 23 })
  const indicator = Object.assign({}, ...icon.props.style)
  const bar = options.tabBarStyle.at(-1)
  expect(indicator.height).toBe(32)
  expect(options.tabBarIconStyle).toMatchObject({
    height: indicator.height,
    marginBottom: 4,
  })
  expect(bar.height).toBe(80 + 24)
  const caption = options.tabBarLabel({ children: movies.label, color: 'white' })
  expect(caption.props.children).toBe(movies.label)
  expect(caption.props.allowFontScaling).toBe(true)
  await act(async () => tree.unmount())
})

test.each([false, true])(
  'enabled tab destinations keep distinct ink through the Android state layer in dark appearance %s',
  async (dark) => {
    const ink = dark ? 'white' : 'black'
    Object.assign(state, { system: false, dark })
    for (const os of ['android', 'web'] as const) {
      state.os = os
      const tree = await render(<NavigationTabs router={tabAdapter} items={items} />)
      const options = tree.root.findByType(router.Tabs).props.screenOptions
      expect(options.tabBarActiveTintColor).toBe(ink)
      expect(options.tabBarInactiveTintColor).toBe(
        os === 'android' ? normalizeColor(ink, 0.78) : dark ? '#a4a1a8' : '#6a6872'
      )
      await act(async () => tree.unmount())
    }
  }
)

test('native sidebar commands leave hardware key handling to the navigation controller', async () => {
  const { listenForSearchShortcut } = await vi.importActual<
    typeof import('../../../packages/platforms/native/src/input/navigation-shortcut.native')
  >('../../../packages/platforms/native/src/input/navigation-shortcut.native.ts')
  const open = vi.fn()
  listenForSearchShortcut(open)
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
  expect(open).not.toHaveBeenCalled()
})

test('a custom caption role styles only same-style labels and leaves UIKit alone', async () => {
  const renderTabs = (system: boolean) => {
    const Tabs = system ? Native.NavigationTabs : NavigationTabs
    state.system = system
    return render(
      <TypographyProvider
        platform="ios"
        bodyFamily="Georgia"
        roles={{ caption: { size: 14, weight: '600', maxFontSizeMultiplier: 1.8 } }}
      >
        <Tabs router={tabAdapter} items={items} />
      </TypographyProvider>
    )
  }
  const system = await renderTabs(true)
  expect(system.root.findByType(router.NativeTabs).props.labelStyle).toBeUndefined()
  await act(async () => system.unmount())
  const drawn = await renderTabs(false)
  const { tabBarLabel } = drawn.root.findByType(router.Tabs).props.screenOptions
  const label = tabBarLabel({ color: 'black', children: 'Home' })
  expect(label.props).toMatchObject({
    allowFontScaling: true,
    dynamicTypeRamp: 'caption1',
    maxFontSizeMultiplier: 1,
  })
  expect(Object.assign({}, ...label.props.style)).toMatchObject({
    fontFamily: 'Georgia',
    fontSize: 14,
    fontWeight: '600',
  })
  await act(async () => drawn.unmount())
})

test('the system tab label stays inside the iPhone bar at an accessibility size', async () => {
  state.fontScale = 3.2
  const tree = await render(
    <TypographyProvider platform="ios">
      <Native.NavigationTabs router={tabAdapter} items={items} />
    </TypographyProvider>
  )
  expect(tree.root.findByType(router.NativeTabs).props.labelStyle).toBeUndefined()
  await act(async () => tree.unmount())
})

test.each(['android', 'web'] as const)(
  'compact %s destinations use the fitting caption at an enlarged preview',
  async (platform) => {
    Object.assign(state, { system: false, os: platform })
    const tree = await render(
      <TypographyProvider platform={platform} scale={3.12}>
        <NavigationTabs router={tabAdapter} items={items} />
      </TypographyProvider>
    )
    const options = tree.root.findByType(router.Tabs).props.screenOptions
    const label = options.tabBarLabel({ children: 'Hotlists' })
    expect(Object.assign({}, ...label.props.style).fontSize).toBe(
      platform === 'android' ? 18 : '1.125rem'
    )
    expect(label.props.allowFontScaling).toBe(true)
    await act(async () => tree.unmount())
  }
)

test.each(['rtl', 'ltr'] as const)(
  'Android shares spare %s tab width only when every caption fits',
  async (direction) => {
    Object.assign(state, { system: false, os: 'android', width: 412 })
    const long = { name: 'events', label: 'Ëxxpëërïëëñççës' }
    const screen = (withAction = false) => (
      <NavigationTabs
        router={tabAdapter}
        items={[...items, long]}
        direction={direction}
        accessory={withAction ? <article /> : undefined}
      />
    )
    const tree = await render(screen())
    const options = () => tree.root.findByType(router.Tabs).props.screenOptions
    const widths = () =>
      tree.root
        .findAllByType(router.Tabs.Screen)
        .map((route) => route.props.options.tabBarItemStyle?.minWidth)
    const measure = async (children: string, ...lines: number[]) => {
      const caption = options().tabBarLabel({ children, color: 'black' })
      expect(caption.props.textBreakStrategy).toBe('balanced')
      await act(async () => {
        caption.props.onTextLayout({
          nativeEvent: { lines: lines.map((width, i) => ({ width, y: i * 24 })) },
        })
      })
    }
    try {
      const ordinary = options().tabBarStyle.at(-1).height
      await measure(items[0].label, 76)
      await measure(long.label, 118, 32)
      expect(widths()).toEqual([undefined, undefined, undefined])
      await measure(items[1].label, 80)
      expect(widths()).toEqual([92, 96, 166])
      expect(options().tabBarStyle.at(-1).height).toBe(ordinary + 24)
      await measure(long.label, 150)
      expect(widths()).toEqual([92, 96, 166])
      expect(options().tabBarStyle.at(-1).height).toBe(ordinary)
      await act(async () => tree.update(screen(true)))
      expect(widths()).toEqual([undefined, undefined, undefined])
      state.width = 600
      await act(async () => tree.update(screen()))
      expect(widths()).toEqual([undefined, undefined, undefined])
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('Android reserves the tallest wrapped caption and releases it after resizing or replacing the route', async () => {
  Object.assign(state, { system: false, os: 'android', width: 412 })
  const long = [{ name: 'events', label: 'Ëxxpëërïëëñççës' }, ...items]
  const screen = (destinations: readonly NavigationTab[]) => (
    <TypographyProvider platform="android" scale={3.12}>
      <NavigationTabs router={tabAdapter} items={destinations} />
    </TypographyProvider>
  )
  const tree = await render(screen(long))
  const options = () => tree.root.findByType(router.Tabs).props.screenOptions
  const height = () => options().tabBarStyle.at(-1).height
  const measure = async (children: string, ...offsets: number[]) => {
    const caption = options().tabBarLabel({ children, color: 'black' })
    await act(async () => {
      caption.props.onTextLayout({ nativeEvent: { lines: offsets.map((y) => ({ y })) } })
    })
  }
  try {
    const ordinary = height()
    await measure(long[0].label, 2, 26)
    await measure(long[1].label, 2)
    expect(height()).toBe(ordinary + 24)
    await measure(long[2].label, 1, 24.5, 48)
    expect(height()).toBe(ordinary + 47)
    await measure(long[2].label, 1)
    expect(height()).toBe(ordinary + 24)
    await act(async () => tree.update(screen(items)))
    expect(height()).toBe(ordinary)
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(['rtl', 'ltr'] as const)(
  'Android %s enlarged rails reclaim horizontal padding without reducing row targets',
  async (direction) => {
    Object.assign(state, { system: false, os: 'android', width: 1280 })
    const screen = (scale: number) => (
      <TypographyProvider platform="android" scale={scale}>
        <NavigationSplitView
          direction={direction}
          sidebar={<NavigationSidebar items={items} onSelect={vi.fn()} />}
        >
          <article />
        </NavigationSplitView>
      </TypographyProvider>
    )
    const tree = await render(screen(1))
    const metrics = () => {
      const scroll = tree.root.findByType('scroll-view' as never)
      const outer = Object.assign({}, ...scroll.props.contentContainerStyle)
      const first = scroll.findAllByType('pressable' as never)[0]
      const row = Object.assign({}, ...first.props.style({ pressed: false }).flat())
      const inset =
        (outer.paddingHorizontal ?? outer.padding) * 2 +
        row.paddingLeft +
        row.paddingRight +
        row.gap
      return { inset, minHeight: row.minHeight }
    }
    try {
      const regular = metrics()
      await act(async () => tree.update(screen(3.12)))
      const large = metrics()
      expect(regular.inset - large.inset).toBeGreaterThanOrEqual(40)
      expect(large.minHeight).toBeGreaterThanOrEqual(48)
      await act(async () => tree.update(screen(1)))
      expect(metrics()).toEqual(regular)
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('constrained browser tabs retain readable captions and horizontal keyboard access', async () => {
  Object.assign(state, { system: false, os: 'web', width: 196 })
  const four = [
    ...items,
    { ...items[0], name: 'extra', label: 'Experiences' },
    { ...items[1], name: 'more', label: 'Theatres' },
  ]
  const tree = await render(
    <NavigationTabs router={tabAdapter} items={four} compactWebCapsule />
  )
  const options = tree.root.findByType(router.Tabs).props.screenOptions
  const first = tree.root.findAll((node) => (node.type as unknown) === 'address')[0]
  expect(
    first.props.options.tabBarButton({ children: 'Home', 'aria-selected': true }).props
      .revealInTabStrip
  ).toBe(true)
  expect(options.tabBarItemStyle.minWidth).toBeGreaterThanOrEqual(68)
  expect(options.tabBarStyle.at(-1).overflowX).toBe('auto')
  await act(async () => tree.unmount())
})

test.each(['ltr', 'rtl'] as const)(
  'Android %s rail protects status icons through focus changes, resizing and rotation',
  async (direction) => {
    Object.assign(state, { os: 'android', system: false, width: 1280 })
    function Header({ color }: { color: string }) {
      useNavigationStatusBarBackground(color)
      return null
    }
    const screen = (top: number, feed: boolean, movie: boolean) => (
      <SafeAreaInsetsContext.Provider value={{ top, left: 0, right: 0, bottom: 56 }}>
        <NavigationSplitView sidebar="Sidebar" direction={direction}>
          {feed && <Header color="#2b0c5c" />}
          {movie && <Header color="#160b24" />}
        </NavigationSplitView>
      </SafeAreaInsetsContext.Provider>
    )
    const tree = await render(screen(24, true, false))
    const strips = () =>
      tree.root.findAll(
        (node) => node.type === ('view' as never) && node.props.pointerEvents === 'none'
      )
    try {
      expect(strips()).toHaveLength(1)
      expect(strips()[0].props.style[0]).toMatchObject({ start: 0, end: -1 })
      expect(strips()[0].props.style).toContainEqual({
        height: 24,
        backgroundColor: '#2b0c5c',
      })
      await act(async () => tree.update(screen(32, true, true)))
      await act(async () => tree.update(screen(32, false, true)))
      expect(strips()[0].props.style).toContainEqual({
        height: 32,
        backgroundColor: '#160b24',
      })
      state.width = 450
      await act(async () => tree.update(screen(32, false, true)))
      expect(strips()).toHaveLength(0)
      state.width = 840
      await act(async () => tree.update(screen(24, false, true)))
      expect(strips()).toHaveLength(1)
      await act(async () => tree.update(screen(24, false, false)))
      expect(strips()).toHaveLength(0)
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test.each(['ltr', 'rtl'] as const)(
  'Android %s keeps route transitions inside the detail pane and gives large labels room',
  async (direction) => {
    Object.assign(state, { os: 'android', system: false, width: 1280 })
    const screen = (scale: number) => (
      <TypographyProvider
        platform="android"
        scale={scale}
        roles={{ title: { size: 18 } }}
      >
        <NavigationSplitView sidebar="Sidebar" direction={direction}>
          <article />
        </NavigationSplitView>
      </TypographyProvider>
    )
    const tree = await render(screen(1))
    const panes = () =>
      tree.root.findAll((node) => (node.type as unknown) === 'view').slice(1)
    const rail = () => Object.assign({}, ...panes()[0].props.style)
    try {
      expect(rail()).toMatchObject({ width: '22%', maxWidth: 232 })
      expect(panes()[1].props.style).toMatchObject({ overflow: 'hidden' })
      expect(panes()[1].props.collapsable).toBe(false)
      await act(async () => tree.update(screen(3.12)))
      // Allow a long destination and its icon without sacrificing most of the route.
      expect(rail().width).toBeGreaterThanOrEqual(360)
      expect(rail().width).toBeLessThanOrEqual(state.width * 0.36)
      const previewWidth = rail().width
      state.fontScale = 2
      await act(async () => tree.update(screen(1.56)))
      expect(rail().width).toBe(previewWidth)
      state.width = 800
      await act(async () => tree.update(screen(1.56)))
      expect(rail().width).toBeLessThanOrEqual(state.width * 0.36)
      state.width = 420
      await act(async () => tree.update(screen(1.56)))
      expect(panes()).toHaveLength(1)
      expect(panes()[0].props.style.overflow).toBeUndefined()
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('Android measures system edges inside the space left by a floating action', async () => {
  Object.assign(state, { os: 'android', system: false })
  const scene = (clearance: number) => (
    <NavigationScrollBottomInset.Provider value={clearance}>
      <NavigationScrollContent>
        <main />
      </NavigationScrollContent>
    </NavigationScrollBottomInset.Provider>
  )
  const tree = await render(scene(104))
  try {
    const pane = () => tree.root.find((node) => String(node.type) === 'safe-provider')
    expect(pane().props.style.marginBottom).toBe(104)
    const safe = pane().find((node) => String(node.type) === 'safe-view')
    expect(safe.props.edges).toEqual(['left', 'right', 'bottom'])
    const scroll = safe.findByType('main')
    await act(async () => tree.update(scene(0)))
    expect(pane().props.style.marginBottom).toBe(0)
    expect(pane().findByType('main')).toBe(scroll)
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(['intrinsic', 'fill'] as const)(
  'embedded Android %s scrolling panes keep reveal without applying the outer insets again',
  async (embedded) => {
    Object.assign(state, { os: 'android', system: false })
    const tree = await render(
      <NavigationScrollBottomInset.Provider value={104}>
        <NavigationScrollContent embedded={embedded}>
          <main />
        </NavigationScrollContent>
      </NavigationScrollBottomInset.Provider>
    )
    try {
      const content = tree.root.findByType('main')
      const pane = content.parent!
      expect(String(pane.type)).toBe('view')
      expect(pane.props.style?.flex).toBe(embedded === 'fill' ? 1 : undefined)
      expect(
        tree.root.findAll((node) => String(node.type) === 'safe-provider')
      ).toHaveLength(0)
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('Android sheet descendants keep the live window top after a pane consumes its title', async () => {
  Object.assign(state, { os: 'android', system: false })
  function SheetInsets() {
    const insets = useContext(SafeAreaInsetsContext)
    return <output>{JSON.stringify(insets)}</output>
  }
  const scene = (top: number) => (
    <SafeAreaInsetsContext.Provider value={{ top, right: 0, left: 0, bottom: 32 }}>
      <NavigationScrollContent>
        <SheetInsets />
      </NavigationScrollContent>
    </SafeAreaInsetsContext.Provider>
  )
  const tree = await render(scene(24))
  const read = () => JSON.parse(String(tree.root.findByType('output').children[0]))
  try {
    expect(read()).toEqual({ top: 24, left: 4, right: 6, bottom: 48 })
    await act(async () => tree.update(scene(36)))
    expect(read()).toEqual({ top: 36, left: 4, right: 6, bottom: 48 })
    await act(async () => tree.update(scene(0)))
    expect(read().top).toBe(0)
    await act(async () =>
      tree.update(
        <SafeAreaInsetsContext.Provider value={null}>
          <NavigationScrollContent>
            <SheetInsets />
          </NavigationScrollContent>
        </SafeAreaInsetsContext.Provider>
      )
    )
    expect(read()).toEqual({ top: 0, left: 4, right: 6, bottom: 48 })
    const safe = tree.root.find((node) => String(node.type) === 'safe-view')
    expect(safe.props.edges).toEqual(['left', 'right', 'bottom'])
    expect(safe.props.style.paddingTop).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a covered Android pane leaves the schedule mounted and restores traversal on dismissal', async () => {
  Object.assign(state, { os: 'android', system: false })
  const scene = (obscured: boolean) => (
    <NavigationScrollContent embedded="fill" obscured={obscured}>
      <main />
    </NavigationScrollContent>
  )
  const tree = await render(scene(false))
  try {
    const content = tree.root.findByType('main')
    await act(async () => tree.update(scene(true)))
    expect(content.parent?.props.importantForAccessibility).toBe('no-hide-descendants')
    expect(content.parent?.props.pointerEvents).toBe('none')
    await act(async () => tree.update(scene(false)))
    expect(tree.root.findByType('main')).toBe(content)
    expect(content.parent?.props.importantForAccessibility).not.toBe(
      'no-hide-descendants'
    )
    expect(content.parent?.props.pointerEvents).not.toBe('none')
  } finally {
    await act(async () => tree.unmount())
  }
})

test('native Material tabs honor route keys, badges and cancelled tab presses', async () => {
  vi.resetModules()
  state.os = 'android'
  state.system = false
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const module = new Module(path)
  module.exports = {
    requireNativeViewManager: (moduleName: string, view: string) =>
      moduleName === 'ThestralMaterialControls' && view === 'MaterialNavigationView'
        ? 'section'
        : undefined,
  }
  require.cache[path] = module
  vi.stubGlobal('expo', { modules: { ThestralMaterialControls: {} } })
  const navigateToTab = vi.fn()
  const emit = vi
    .fn()
    .mockReturnValueOnce({ defaultPrevented: true })
    .mockReturnValue({ defaultPrevented: false })
  let tree: TestRenderer.ReactTestRenderer | undefined
  try {
    const { MaterialTabs } =
      await import('../../../packages/ui/src/components/navigation/navigation-tabs/material-navigation')
    tree = await render(
      <MaterialTabs
        items={items}
        {...materialSelection({
          state: {
            index: 0,
            routes: [
              { name: 'home', key: 'route-1' },
              { name: 'search', key: 'route-2' },
            ],
          },
          insets: { bottom: 24 },
          navigateToTab,
          emitter: { emit },
        })}
      />
    )
    const view = tree.root.findByType('section').props
    expect(view.configuration).toMatchObject({
      kind: 'tabs',
      items: [
        {
          id: 'home',
          testID: 'tab-home',
          systemImage: 'house.fill',
          selected: true,
          badge: '0',
        },
        { id: 'search', selected: false, accessibilityLabel: 'Search' },
      ],
    })
    await act(async () =>
      view.onIntrinsicSize({ nativeEvent: { width: 411, height: 81 } })
    )
    expect(tree.root.findByType('section').props.style.height).toBe(81)
    view.onAction({ nativeEvent: { id: 'search' } })
    expect(emit).toHaveBeenCalledWith({
      type: 'tabPress',
      target: 'route-2',
      canPreventDefault: true,
    })
    expect(navigateToTab).not.toHaveBeenCalled()
    view.onAction({ nativeEvent: { id: 'search' } })
    expect(navigateToTab).toHaveBeenCalledWith('route-2')
  } finally {
    await act(async () => tree?.unmount())
    vi.unstubAllGlobals()
    state.os = 'ios'
    state.system = true
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})

test('native Android destinations use Material tabs, a navigation rail and a floating action', async () => {
  state.os = 'android'
  state.width = 1080
  vi.resetModules()
  const navigation =
    await import('../../../packages/ui/src/components/navigation/navigation-tabs/tabs.native')
  const select = vi.fn(),
    press = vi.fn()
  const tree = await render(
    <>
      <navigation.NavigationTabs router={tabAdapter} items={items} />
      <navigation.NavigationSidebar
        title="Destinations"
        items={items}
        selected="home"
        onSelect={select}
      />
      <navigation.NavigationAccessoryButton
        icon={<i />}
        label="Add"
        onPress={press}
        symbol="plus"
      />
    </>
  )
  try {
    const [rail, fab] = tree.root.findAllByType('section')
    expect(rail.props.configuration).toMatchObject({
      kind: 'rail',
      items: [
        { id: 'home', testID: 'tab-home', selected: true, badge: '0' },
        { id: 'search', selected: false },
      ],
    })
    expect(fab.props.configuration).toMatchObject({
      kind: 'accessory',
      items: [{ id: 'accessory', label: 'Add' }],
    })
    expect(fab.props.testID).toBeUndefined()
    await act(async () =>
      fab.props.onIntrinsicSize({ nativeEvent: { width: 58, height: 57 } })
    )
    expect(fab.props.style).toEqual({ width: 58, height: 57 })
    rail.props.onAction({ nativeEvent: { id: 'search' } })
    fab.props.onAction()
    expect(select).toHaveBeenCalledExactlyOnceWith('search')
    expect(press).toHaveBeenCalledOnce()
    const tabs = tree.root.findByType(router.Tabs)
    expect(tabs.props.tabBar({}).type.name).toBe('MaterialTabs')
    expect(tree.root.findAllByType('pressable' as never)).toHaveLength(0)

    await act(async () =>
      tree.update(
        <navigation.NavigationTabs
          router={createTabRouter({ ...router })}
          items={items}
        />
      )
    )
    expect(tree.root.findByType(router.Tabs).props.tabBar({}).type.name).toBe(
      'MaterialTabs'
    )
    const first = tree.root.findAllByType('address')[0]
    expect(first.props.name).toBe('home')
    expect(first.props.options.tabBarButtonTestID).toBe('tab-home')
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(['ltr', 'rtl'] as const)(
  'Android keeps the Material host through a %s route change, resize and hide',
  async (direction) => {
    state.os = 'android'
    vi.resetModules()
    const native =
      await import('../../../packages/ui/src/components/navigation/navigation-tabs/tabs.native')
    const destinations = (hidden: boolean) => (
      <native.NavigationTabs
        router={tabAdapter}
        direction={direction}
        items={items}
        hidden={hidden}
        iconOnly
      />
    )
    const app = await render(destinations(false))
    const routes = items.map((item) => ({ name: item.name, key: item.name + '-route' }))
    const emit = vi.fn(() => ({ defaultPrevented: false }))
    const navigateToTab = vi.fn()
    const renderBar = (index: number, bottom: number) =>
      app.root.findByType(router.Tabs).props.tabBar({
        state: { index, routes },
        insets: { bottom },
        navigateToTab,
        emitter: { emit },
      })
    const mounted = await render(renderBar(0, 24))
    try {
      const bar = mounted.root.findByType('section')
      expect(bar.props.configuration).toMatchObject({
        kind: 'tabs',
        iconOnly: true,
        items: [
          { id: 'home', selected: true, systemImage: 'house.fill', badge: '0' },
          { id: 'search', selected: false, accessibilityLabel: 'Search' },
        ],
      })
      bar.props.onAction({ nativeEvent: { id: 'removed-destination' } })
      expect(emit).not.toHaveBeenCalled()
      bar.props.onAction({ nativeEvent: { id: 'home' } })
      expect(emit).toHaveBeenCalledExactlyOnceWith({
        type: 'tabPress',
        target: 'home-route',
        canPreventDefault: true,
      })
      expect(navigateToTab).not.toHaveBeenCalled()
      bar.props.onAction({ nativeEvent: { id: 'search' } })
      expect(navigateToTab).toHaveBeenCalledExactlyOnceWith('search-route')
      state.dark = true
      state.width = 732
      await act(async () => mounted.update(renderBar(1, 36)))
      expect(mounted.root.findByType('section')).toBe(bar)
      expect(bar.props.configuration).toMatchObject({
        dark: true,
        items: [
          { id: 'home', selected: false, systemImage: 'house' },
          { id: 'search', selected: true, accessibilityLabel: 'Search' },
        ],
      })
      expect(mounted.root.findByType('view' as never).props.style.marginBottom).toBe(36)
      expect(mounted.root.findAllByType('pressable' as never)).toHaveLength(0)
      await act(async () => app.update(destinations(true)))
      // Even when hidden, an explicit renderer prevents the router's JS tab bar.
      expect(renderBar(1, 36)).toBeNull()
      await act(async () => app.update(destinations(false)))
      await act(async () => mounted.update(renderBar(1, 36)))
      expect(mounted.root.findByType('section').props.configuration.kind).toBe('tabs')
    } finally {
      await act(async () => {
        mounted.unmount()
        app.unmount()
      })
    }
  }
)
