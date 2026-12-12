import { TypographyProvider } from '@thestralui/web/typography'
import { act, createElement, type PropsWithChildren } from 'react'
import { normalizeColor } from '@thestralui/web'
import TestRenderer from 'react-test-renderer'
import { beforeEach, expect, test, vi } from 'vitest'
import { scrollViewportForOverlay } from '../src/navigationScroll'
import {
  NavigationScrollContent,
  NavigationSidebar,
  NavigationSplitView,
  NavigationTabs,
  type NavigationTab,
} from '../src/tabs'

const state = vi.hoisted(() => ({
  system: true,
  width: 390,
  fontScale: 1,
  pad: false,
  os: 'ios',
  dark: false,
}))
vi.mock('../src/navigationPrimitives', () => ({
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
}))
// The controlled Platform mock exercises the web branch in each renderer project.
vi.mock('../src/searchShortcut', async () => vi.importActual('../src/searchShortcut.ts'))
vi.mock('../src/navigationSafeArea', async () => ({
  SafeAreaInsetsContext: (await import('react')).createContext({ bottom: 24 }),
  SafeAreaProvider: 'safe-provider',
  SafeAreaView: 'safe-view',
}))
vi.mock('../src/index', () => ({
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
    tabScreenOptions: { tabBarStyle: { backgroundColor: 'white' } },
  }),
}))
const router = {
  Tabs: Object.assign(({ children }: PropsWithChildren) => <>{children}</>, {
    Screen: (props: { name: string }) => createElement('address', props),
  }),
  NativeTabs: Object.assign((props: PropsWithChildren) => <section {...props} />, {
    Trigger: Object.assign((props: PropsWithChildren) => <article {...props} />, {
      Label: (props: PropsWithChildren) => <label {...props} />,
      Icon: (props: { sf: unknown }) => createElement('i', props),
      Badge: (props: PropsWithChildren) => <sup {...props} />,
    }),
  }),
}
vi.mock('react-native-screens/experimental', () => ({
  SafeAreaView: 'section',
  Split: {},
  ScrollViewMarker: 'figure',
}))
vi.mock('../src/tabHosts', () => ({
  SystemSplitContent: (props: PropsWithChildren) => <summary {...props} />,
  SystemScrollContent: (props: PropsWithChildren) => <figure {...props} />,
  getTabHosts: () =>
    state.system ? { split: { Host: 'main', Column: 'aside' } } : undefined,
}))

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
    typeof import('../src/tabHosts.native')
  >('../src/tabHosts.native')
  const scroll = <article />
  const screen = (height: number) => (
    <SystemScrollContent minimumBottomInset={height}>{scroll}</SystemScrollContent>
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
    width: 390,
    fontScale: 1,
    pad: false,
    os: 'ios',
    dark: false,
  })
})

test('system tabs preserve native gestures and pass local direction, icons, badges and search role', async () => {
  const tree = await render(
    <NavigationTabs router={router} items={items} direction="rtl" />
  )
  expect(tree.root.findByType('section').props).toMatchObject({
    hidden: false,
    minimizeBehavior: 'onScrollDown',
    unstable_nativeProps: { direction: 'rtl' },
  })
  const [home, search] = tree.root.findAllByType('article')
  expect(home.props).toMatchObject({ testID: 'tab-home', accessibilityLabel: 'Home' })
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
  await act(async () => tree.unmount())
})

test('a caller can supply the accent of the system tab capsule', async () => {
  const tree = await render(
    <NavigationTabs router={router} items={items} selectedTintColor="#ffffff" />
  )
  expect(tree.root.findByType('section').props.tintColor).toBe('#ffffff')
  await act(async () => tree.unmount())
})

test('the icon-only header retains each native destination and its spoken label', async () => {
  const tree = await render(
    <NavigationTabs router={router} items={items} iconOnly minimizeBehavior="never" />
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
    <NavigationSplitView nativeSplitEnabled sidebar="Sidebar" direction="rtl">
      <NavigationTabs router={router} items={items} />
    </NavigationSplitView>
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
      router={{ ...router, Tabs }}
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
  await act(async () => tree.unmount())
})

test('only compact web receives a requested centered capsule and separated peer targets', async () => {
  Object.assign(state, { system: false, os: 'web', width: 393 })
  const renderTabs = () => (
    <NavigationTabs router={router} items={items} compactWebCapsule />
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
      <NavigationTabs router={router} items={items} />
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

test('requires an enabled native build before mounting optional split and scroll hosts', async () => {
  Object.assign(state, { pad: true, width: 1024 })
  const screen = (enabled: boolean) => (
    <NavigationSplitView sidebar="Sidebar" nativeSplitEnabled={enabled}>
      <NavigationScrollContent>
        <div />
      </NavigationScrollContent>
    </NavigationSplitView>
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
vi.mock('react-native', () => ({ Platform: device }))

test('earlier iOS and Android do not load the system tab and split hosts', async () => {
  const { getTabHosts } = await vi.importActual<typeof import('../src/tabHosts.native')>(
    '../src/tabHosts.native'
  )
  device.OS = 'ios'
  device.Version = '18.6'
  expect(getTabHosts()).toBeUndefined()
  device.OS = 'android'
  device.Version = 36
  expect(getTabHosts()).toBeUndefined()
})

test('system detail follows the split column’s horizontal safe areas as the sidebar moves', async () => {
  const { SystemSplitContent } = await vi.importActual<
    typeof import('../src/tabHosts.native')
  >('../src/tabHosts.native')
  const tree = await render(
    <SystemSplitContent>
      <div />
    </SystemSplitContent>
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
  const tree = await render(<NavigationTabs router={router} items={controls} />)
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

test.each([false, true])(
  'enabled tab destinations keep distinct ink through the Android state layer in dark appearance %s',
  async (dark) => {
    const ink = dark ? 'white' : 'black'
    Object.assign(state, { system: false, dark })
    for (const os of ['android', 'web']) {
      state.os = os
      const tree = await render(<NavigationTabs router={router} items={items} />)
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
    typeof import('../src/searchShortcut.native')
  >('../src/searchShortcut.native.ts')
  const open = vi.fn()
  listenForSearchShortcut(open)
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
  expect(open).not.toHaveBeenCalled()
})

test('a custom caption role styles the system tab and the drawn destination label', async () => {
  const renderTabs = (system: boolean) => {
    state.system = system
    return render(
      <TypographyProvider
        platform="ios"
        bodyFamily="Georgia"
        roles={{ caption: { size: 14, weight: '600', maxFontSizeMultiplier: 1.8 } }}
      >
        <NavigationTabs router={router} items={items} />
      </TypographyProvider>
    )
  }
  const system = await renderTabs(true)
  expect(system.root.findByType(router.NativeTabs).props.labelStyle).toMatchObject({
    fontFamily: 'Georgia',
    fontSize: 14,
    fontWeight: '600',
  })
  await act(async () => system.unmount())
  const drawn = await renderTabs(false)
  const { tabBarLabel } = drawn.root.findByType(router.Tabs).props.screenOptions
  const label = tabBarLabel({ color: 'black', children: 'Home' })
  expect(label.props).toMatchObject({
    allowFontScaling: true,
    dynamicTypeRamp: 'caption1',
    maxFontSizeMultiplier: 1.8,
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
      <NavigationTabs router={router} items={items} />
    </TypographyProvider>
  )
  expect(tree.root.findByType(router.NativeTabs).props.labelStyle.fontSize).toBeCloseTo(
    14
  )
  await act(async () => tree.unmount())
})

test.each(['android', 'web'] as const)(
  'compact %s destinations use the fitting caption at an enlarged preview',
  async (platform) => {
    Object.assign(state, { system: false, os: platform })
    const tree = await render(
      <TypographyProvider platform={platform} scale={3.12}>
        <NavigationTabs router={router} items={items} />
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

test('constrained browser tabs retain readable captions and horizontal keyboard access', async () => {
  Object.assign(state, { system: false, os: 'web', width: 196 })
  const four = [
    ...items,
    { ...items[0], name: 'extra', label: 'Experiences' },
    { ...items[1], name: 'more', label: 'Theatres' },
  ]
  const tree = await render(
    <NavigationTabs router={router} items={four} compactWebCapsule />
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
