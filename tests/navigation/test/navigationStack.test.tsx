import './configure'
import { createStackAdapter } from '@thestralui/private-ui/expo-stack'
import type {
  ControlPlatform,
  NativeControl,
} from '../../../packages/thestralui/src/setup/constants/controlCapabilities'
import { getTypography, TypographyProvider } from 'thestralui/styling'
import {
  act,
  createElement,
  Profiler,
  startTransition,
  useReducer,
  useState,
  type ReactElement,
} from 'react'
import { normalizeColor } from 'thestralui/styling'
import TestRenderer from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import {
  NavigationBar,
  NavigationSearchField,
  NavigationScrollGroup,
  NavigationScrollGroups,
  NavigationStack,
  NavigationStackProvider,
  NavigationToolbar,
  useNavigationScrollToTop,
} from '../../../packages/ui/src/components/navigation/navigation-bar/stack.native'
import {
  DrawnNavigationBar,
  DrawnNavigationToolbar,
  DrawnSearchField,
} from '../../../packages/ui/src/components/navigation/navigation-stack/stack-fallback'
import { createNavigationScrollHook } from '../../../packages/ui/src/components/navigation/navigation-stack/navigation-scroll'
import {
  scrollGroupAdjustment,
  scrollRowOffsets,
  type ScrollGroups,
} from '../../../packages/ui/src/components/navigation/navigation-stack/navigation-scroll-groups'
import { NavigationDirection } from '../../../packages/ui/src/components/navigation/navigation-stack/navigation-layout'
import { NavigationSplitView as NativeSplitView } from '../../../packages/ui/src/components/navigation/navigation-tabs/tabs.native'
import { NavigationSplitView as WebSplitView } from '../../../packages/ui/src/components/navigation/navigation-tabs/tabs.js'
import { SafeAreaInsetsContext } from '../../../packages/ui/src/components/navigation/navigation-stack/navigation-safe-area'
import {
  NavigationItemButton,
  NavigationPortrait,
} from '../../../packages/ui/src/components/navigation/navigation-stack/navigation-typography'
import { NavigationHeaderCircle } from '../../../packages/ui/src/components/navigation/navigation-bar/navigation-header-circle.native'
import { WebSearchField } from '../../../packages/ui/src/components/navigation/navigation-search-field/web-search-field'

const platform = vi.hoisted(() => ({
  OS: 'ios' as ControlPlatform,
  Version: '26.2',
  width: 393,
  fontScale: 1,
}))
const hideSearchKeyboard = vi.hoisted(() => vi.fn())
const appearance = vi.hoisted(() => ({ dark: false }))
const screenFlags = vi.hoisted(() => ({
  experiment: {
    synchronousHeaderSubviewUpdatesEnabled: true,
    synchronousHeaderConfigUpdatesEnabled: true,
    synchronousScreenUpdatesEnabled: true,
  },
}))
vi.mock('react-native-screens', () => ({ featureFlags: screenFlags }))
vi.mock(
  '../../../packages/ui/src/components/navigation/navigation-tabs/tab-hosts.native',
  () => ({ getTabHosts: () => undefined })
)
vi.mock('react-native', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-native')>()),
  Platform: platform,
  PlatformColor: (name: string) => name,
  Image: 'img',
}))
vi.mock('thestralui/glass', () => ({
  Glass: 'material',
  isSystemGlassPlatform: () => true,
}))
vi.mock('@thestralui/react-native-svg', async (load) => ({
  ...(await load<typeof import('@thestralui/react-native-svg')>()),
  Svg: 'svg',
  Path: 'path',
}))
vi.mock(
  '../../../packages/ui/src/components/navigation/navigation-stack/navigation-safe-area',
  async () => ({
    SafeAreaInsetsContext: (await import('react')).createContext(null),
    SafeAreaView: 'safe-view',
    SafeAreaProvider: vi.fn((props: object) => createElement('safe-provider', props)),
  })
)
vi.mock('../../../packages/ui/src/runtime/ports/control-mode', async (load) => {
  const api =
    await load<typeof import('../../../packages/ui/src/runtime/ports/control-mode')>()
  const getNativeCapabilities = () => ({
    ...api.getNativeCapabilities(),
    platform: platform.OS,
    liquidGlassActive: platform.OS === 'ios' && platform.Version.startsWith('26'),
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
      const entry = resolveControl(name, controlCapabilities(platform.OS, 26))
      const host = 'view' in entry ? entry.view : undefined
      return view ?? (host === 'MaterialNavigationView' ? 'section' : host)
    },
  }
})
vi.mock(
  '../../../packages/ui/src/components/navigation/navigation-stack/navigation-primitives',
  async () => ({
    Platform: platform,
    hideSearchKeyboard,
    enterKeyType: (
      await vi.importActual<
        typeof import('../../../packages/ui/src/components/navigation/navigation-stack/navigation-primitives.native')
      >(
        '../../../packages/ui/src/components/navigation/navigation-stack/navigation-primitives.native'
      )
    ).enterKeyType,
    PortraitImage: (
      await vi.importActual<
        typeof import('../../../packages/ui/src/components/navigation/navigation-stack/navigation-primitives.native')
      >(
        '../../../packages/ui/src/components/navigation/navigation-stack/navigation-primitives.native'
      )
    ).PortraitImage,
    I18nManager: { isRTL: false },
    useWindowDimensions: () => ({ width: platform.width, fontScale: platform.fontScale }),
    StyleSheet: { create: (styles: object) => styles, hairlineWidth: 0.5 },
    View: 'div',
    Text: 'span',
    TextInput: 'input',
    Pressable: 'button',
  })
)
vi.mock(
  '../../../packages/ui/src/components/navigation/navigation-stack/use-native-navigation-theme',
  () => ({
    useNativeNavigationTheme: () => ({
      surfaces: { hover: '#eee', press: '#ddd', selected: '#eee' },
      theme: {
        dark: appearance.dark,
        fonts: { regular: { fontFamily: 'System' }, bold: { fontFamily: 'System' } },
        colors: {
          text: appearance.dark ? 'white' : 'black',
          primary: 'navy',
          card: appearance.dark ? 'black' : 'white',
          inactive: 'gray',
          border: 'gray',
        },
      },
    }),
  })
)

const element = (type: string) => (props: object) => createElement(type, props)
const routerHosts = {
  Stack: Object.assign(element('main'), {
    Screen: Object.assign(element('article'), { BackButton: element('nav') }),
    Header: element('header'),
    Title: element('h1'),
    SearchBar: element('input'),
    Toolbar: Object.assign(element('section'), {
      Button: element('button'),
      Menu: element('menu'),
      MenuAction: element('li'),
      Spacer: element('hr'),
      View: element('aside'),
    }),
  }),
  ThemeProvider: element('aside'),
  useIsFirstRoute: () => false,
  useIsFocused: () => true,
}
const hosts = createStackAdapter(routerHosts)
const action = {
  id: 'save',
  label: 'Save',
  systemImage: 'bookmark.fill',
  selected: true,
  onPress: vi.fn(),
} as const
const back = { id: 'back', label: 'Return to library', onPress: vi.fn() }
const menu = {
  id: 'options',
  label: 'Actions',
  systemImage: 'ellipsis',
  actions: [action],
} as const
let tree: TestRenderer.ReactTestRenderer
async function render(node: ReactElement, first = false) {
  await act(async () => {
    tree = TestRenderer.create(
      <TypographyProvider platform={platform.OS as 'ios' | 'android' | 'web'}>
        <NavigationStackProvider value={{ ...hosts, useIsFirstRoute: () => first }}>
          {node}
        </NavigationStackProvider>
      </TypographyProvider>
    )
  })
}
afterEach(async () => {
  platform.fontScale = 1
  if (tree) await act(async () => tree.unmount())
})

const scrollEvent = (y: number, x = 0) => ({ nativeEvent: { contentOffset: { x, y } } })

test('a trailing portrait is pinned to the route so the compact UIKit bar cannot send it into overflow', async () => {
  const profile = {
    id: 'account',
    label: 'Account',
    portrait: { uri: 'https://example.test/portrait', initials: 'MA' },
    onPress: vi.fn(),
  }
  await render(
    <NavigationBar
      title="Harbour"
      titleAlignment="leading"
      trailing={[
        { id: 'credits', label: 'Credits', value: '405', onPress: vi.fn() },
        profile,
      ]}
    />
  )
  expect(tree.root.findByType(NavigationPortrait).props).toMatchObject({
    action: profile,
    pinned: true,
  })
  expect(
    tree.root.findAllByType('button').map((button) => button.props.accessibilityLabel)
  ).toEqual(['Credits'])
})

test('a section can continue its surface behind the system bar and select a compact title', async () => {
  await render(
    <NavigationBar
      title="Harbour"
      titleRole="eyebrow"
      foregroundColor="#ffffff"
      backgroundColor="#281845"
    />
  )
  expect(tree.root.findByType('header').props).toMatchObject({
    transparent: true,
    style: { backgroundColor: '#281845', color: '#ffffff' },
  })
  expect(tree.root.findByType('h1').props.style).toEqual({ color: '#ffffff' })
})

test('a dedicated search row stays below its title', async () => {
  await render(
    <NavigationSearchField
      label="Search"
      value=""
      onChangeText={() => {}}
      placement="stacked"
    />
  )
  expect(tree.root.findByType('input').props).toMatchObject({
    placement: 'stacked',
    allowToolbarIntegration: false,
  })
})

test('system search lets UIKit choose placement at every content size', async () => {
  const field = () => (
    <TypographyProvider platform="ios" roles={{ body: { size: 14, leading: 20 / 14 } }}>
      <NavigationStackProvider value={hosts}>
        <NavigationSearchField label="Search" value="Harbour" onChangeText={() => {}} />
      </NavigationStackProvider>
    </TypographyProvider>
  )
  await act(async () => {
    tree = TestRenderer.create(field())
  })
  const input = tree.root.findByType('input')
  const updateField = () => tree.update(field())
  for (const scale of [1, 3.12, 1]) {
    platform.fontScale = scale
    await act(updateField)
    expect(input.props.placement).toBeUndefined()
    expect(input.props.allowToolbarIntegration).toBeUndefined()
  }
})

test('a two-line leading control is a single accessible native item', async () => {
  const location = {
    id: 'area',
    label: 'Open Harbour',
    onPress: vi.fn(),
    content: {
      title: 'Harbour',
      subtitle: 'Port',
      imageURI: 'file:///pin.png',
      imageSize: 22,
      width: 138,
      disclosure: true,
    },
  }
  await render(<NavigationBar title="" leading={[location]} foregroundColor="#fff" />)
  const item = tree.root.findByType('button')
  expect(item.props).toMatchObject({
    accessibilityLabel: location.label,
    children: location.content.title,
    onPress: location.onPress,
  })
  expect(tree.root.findAllByType(NavigationItemButton)).toHaveLength(0)
  expect(tree.root.findAllByType('aside')).toHaveLength(0)
})

test('the declared header appearance travels with glass content into the system toolbar', async () => {
  const balance = {
    id: 'balance',
    label: 'Credits',
    onPress: vi.fn(),
    content: {
      title: '405',
      imageURI: 'file:///coin.png',
      imageSize: 24,
      width: 63,
      material: 'glass' as const,
    },
  }
  appearance.dark = true
  try {
    await render(<NavigationBar title="" trailing={[balance]} foregroundColor="white" />)
    expect(tree.root.findByType('button').props).toMatchObject({
      accessibilityLabel: balance.label,
      children: '405',
      onPress: balance.onPress,
    })
    expect(tree.root.findByType('button').props.style).toBeUndefined()
    expect(tree.root.findAllByType('aside')).toHaveLength(0)
  } finally {
    appearance.dark = false
  }
})

test('UIKit sizes a changing value without a measured custom bar view', async () => {
  const item = (title: string) => (
    <NavigationStackProvider value={hosts}>
      <NavigationBar
        title="Wallet"
        trailing={[
          {
            ...action,
            content: { title, minWidth: 63, imageURI: 'file:///coin.png', imageSize: 24 },
          },
        ]}
      />
    </NavigationStackProvider>
  )
  await render(item('405'))
  const updateTitle = (title: string) => act(async () => tree.update(item(title)))
  for (const title of ['405', '500000', '1']) {
    await updateTitle(title)
    const button = tree.root.findByType('button')
    expect(button.props.children).toBe(title)
    expect(button.props.style).toBeUndefined()
    expect(tree.root.findAllByType('aside')).toHaveLength(0)
  }
})

test('a symbol on a tinted header has one native material and keeps its named action', async () => {
  const onPress = vi.fn()
  const action = {
    id: 'category',
    label: 'Browse sections',
    systemImage: 'house' as const,
    onPress,
    symbolGlass: {
      diameter: 36,
      pointSize: 18,
      tint: '#311747',
      foregroundColor: '#fff',
    },
  }
  await render(<NavigationBar title="Dining" leading={[action]} />)
  const item = tree.root.findByType('button')
  expect(item.props).toMatchObject({
    icon: 'house',
    accessibilityLabel: 'Browse sections',
  })
  expect(tree.root.findAllByType('aside')).toHaveLength(0)
  item.props.onPress()
  expect(onPress).toHaveBeenCalledOnce()
})

test.each<'web' | 'android'>(['web', 'android'])(
  'an accessibility-sized compact %s header gives its title menu a separate row',
  async (os) => {
    platform.OS = os
    try {
      await render(
        <TypographyProvider scale={3.12}>
          <DrawnNavigationBar
            title="Lantern Quarter"
            titleRole="eyebrow"
            titleMenu={menu}
            subtitle="Bellhaven"
            trailing={[action]}
          />
        </TypographyProvider>
      )
      const title = tree.root.findAll(
        (node) => node.props.testID === menu.id && node.type === 'button'
      )[0]
      expect(
        tree.root
          .findAllByType('div')
          .find(
            (node) =>
              [node.props.style].flat().some((style) => style?.flexBasis === '100%') &&
              node.findAllByType('button').includes(title)
          )
      ).toBeDefined()
    } finally {
      platform.OS = 'ios'
    }
  }
)

test.each<'web' | 'android'>(['web', 'android'])(
  'the %s category menu attaches a single symbol to its area line',
  async (os) => {
    platform.OS = os
    try {
      await render(
        <DrawnNavigationBar
          title="Salons"
          subtitle="Harbour"
          titleMenu={{ ...menu, disclosureLine: 'subtitle' }}
        />
      )
      const symbol = tree.root.findByType('svg')
      expect(symbol.props.width).toBeCloseTo(
        getTypography('caption', { platform: os as 'android' | 'web' }).size * 0.78
      )
      expect(symbol.parent?.parent?.findByType('span').children).toEqual(['Harbour'])
    } finally {
      platform.OS = 'ios'
    }
  }
)

test.each([
  { line: 'title', system: 1.3, preview: 1, cap: 0 },
  { line: 'subtitle', system: 2, preview: 1, cap: 0 },
  { line: 'title', system: 2, preview: 1.56, cap: 0 },
  { line: 'subtitle', system: 2, preview: 1.56, cap: 1.5 },
] as const)(
  'Android scales the $line disclosure with its own role at $system × $preview, capped at $cap',
  async ({ line, system, preview, cap }) => {
    platform.OS = 'android'
    platform.fontScale = system
    try {
      await render(
        <TypographyProvider
          scale={preview}
          roles={{ caption: { maxFontSizeMultiplier: cap } }}
        >
          <DrawnNavigationBar
            title="Lantern Quarter"
            titleRole="eyebrow"
            subtitle="Bellhaven"
            titleMenu={{ ...menu, disclosureLine: line }}
          />
        </TypographyProvider>
      )
      const symbol = tree.root.findByType('svg')
      const text = symbol.parent!.parent!.findByType('span')
      expect(text.children).toEqual([line === 'title' ? 'Lantern Quarter' : 'Bellhaven'])
      const size = Object.assign({}, ...text.props.style).fontSize
      expect(symbol.props.width).toBeCloseTo(
        size * 0.78 * Math.min(system, cap || Infinity)
      )
      expect(symbol.props.height).toBe(symbol.props.width)
    } finally {
      platform.OS = 'ios'
    }
  }
)

test('a circular header action preserves its selected and expanded state and the full hit area', async () => {
  const onPress = vi.fn()
  await render(
    <NavigationHeaderCircle
      action={{ ...action, icon: <span />, expanded: true, onPress }}
      diameter={40}
      pointSize={18}
      tint="#362a3a"
      foregroundColor="#fff"
    />
  )
  const button = tree.root.findByType('NavigationItemButtonView' as never)
  expect(button.props).toMatchObject({
    selected: true,
    expanded: true,
    name: 'Save',
    identifier: 'save',
    disabled: false,
    details: { symbol: 'bookmark.fill' },
    style: { width: 44, height: 44 },
  })
  expect(tree.root.findAllByType('button')).toHaveLength(0)
  await act(async () => button.props.onSelect())
  expect(onPress).toHaveBeenCalledOnce()
})

test.each(['ltr', 'rtl'] as const)(
  'Android %s header places a tinted symbol inside one focused 48 dp action',
  async (direction) => {
    platform.OS = 'android'
    const open = vi.fn()
    const symbolGlass = {
      diameter: 40,
      pointSize: 18,
      tint: '#30233a',
      foregroundColor: '#f8f1ff',
    }
    try {
      await render(
        <NavigationDirection.Provider value={direction}>
          <DrawnNavigationBar
            title="Cinema"
            subtitle="Harbour"
            titleMenu={menu}
            leading={[
              {
                id: 'sections',
                label: 'All sections',
                icon: <i />,
                symbolGlass,
                onPress: open,
              },
            ]}
          />
        </NavigationDirection.Provider>
      )
      const buttons = tree.root.findAllByType('button')
      expect(buttons.map((n) => n.props.testID)).toEqual(['sections', 'options'])
      const [control, title] = buttons
      const style = () =>
        Object.assign({}, ...control!.props.style({ pressed: false }).flat(2))
      expect(style()).toMatchObject({ minWidth: 48, minHeight: 48, width: 48 })
      expect(control!.props.accessibilityLabel).toBe('All sections')
      expect(control!.props.android_ripple).toMatchObject({
        foreground: true,
        radius: 24,
      })
      const face = control!.findByType('i').parent!
      expect(face.props.pointerEvents).toBe('none')
      expect(face.props.style).toMatchObject({
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: symbolGlass.tint,
      })
      const bar = tree.root
        .findAllByType('div')
        .find(
          (n) =>
            Array.isArray(n.props.style) &&
            Object.assign({}, ...n.props.style).minHeight === 64
        )!
      const layout = Object.assign({}, ...bar.props.style)
      const caption = title!.parent!.parent!
      expect(layout.paddingStart).toBe(16)
      expect(layout.gap).toBe(4)
      expect(Object.assign({}, ...caption.props.style).paddingStart).toBe(0)
      // Fabric can map physical padding to the same edge as a logical inset.
      for (const row of [layout, Object.assign({}, ...caption.props.style)]) {
        expect(row.paddingLeft).toBeUndefined()
        expect(row.paddingRight).toBeUndefined()
        expect(row.paddingEnd).toBe(8)
      }
      await act(async () => control!.props.onFocus())
      expect(style().borderColor).toBe(symbolGlass.foregroundColor)
      await act(async () => control!.props.onPress({}))
      expect(open).toHaveBeenCalledOnce()
      await act(async () => control!.props.onBlur())
      expect(style().borderColor).toBe('transparent')
    } finally {
      platform.OS = 'ios'
    }
  }
)

test.each<'web' | 'android'>(['web', 'android'])(
  '%s leaves a plain header icon and invalid circle unstyled',
  async (os) => {
    platform.OS = os
    try {
      const circle = {
        diameter: os === 'web' ? 40 : NaN,
        pointSize: 18,
        tint: '#321',
        foregroundColor: '#fff',
      }
      await render(
        <DrawnNavigationBar
          title="Area"
          leading={[
            { ...action, id: 'first', icon: <i /> },
            { ...action, id: 'second', icon: <i />, symbolGlass: circle },
          ]}
        />
      )
      for (const icon of tree.root.findAllByType('i')) {
        expect(icon.parent!.type).toBe('button')
      }
    } finally {
      platform.OS = 'ios'
    }
  }
)

test('the drawn back glyph inherits the explicit header foreground', async () => {
  await render(
    <DrawnNavigationBar title="Search" foregroundColor="#f8f1ff" back={back} />
  )
  expect(tree.root.findByType('path').props.stroke).toBe('#f8f1ff')
})

test('a branded back action keeps its material and focus ring readable in a light browser', async () => {
  platform.OS = 'web'
  try {
    const foreground = '#f8f1ff'
    await render(
      <DrawnNavigationBar
        title="Search"
        foregroundColor={foreground}
        backgroundColor="#301825"
        back={back}
      />
    )
    const button = tree.root.findByType('button')
    const style = (pressed = false) =>
      Object.assign({}, ...button.props.style({ pressed }).flat(2))
    await act(async () => button.props.onHoverIn())
    expect(style().backgroundColor).toBe(normalizeColor(foreground, 0.08))
    expect(style(true).backgroundColor).toBe(normalizeColor(foreground, 0.12))
    await act(async () => button.props.onFocus())
    expect(style().borderColor).toBe(foreground)
  } finally {
    platform.OS = 'ios'
  }
})

test('an individual value pill can use the smaller role without changing the header title', async () => {
  await render(
    <NavigationBar
      title="Lantern Quarter"
      titleRole="title"
      trailing={[
        {
          id: 'balance',
          label: 'Credits',
          value: '405',
          compactValue: true,
          onPress: vi.fn(),
        },
      ]}
    />
  )
  const header = tree.root.findByType('h1')
  const pill = tree.root.findByType('button')
  expect(header.props.style).toBeUndefined()
  expect(pill.props.style).toBeUndefined()
  expect(pill.props.children).toBe('405')
})

test('a plain location action keeps its UIKit icon and activation', async () => {
  const location = {
    ...action,
    systemImage: 'mappin' as const,
    hidesSharedBackground: true,
  }
  await render(<NavigationBar title="Harbour" leading={[location]} />)
  const button = tree.root.findByType('button')
  expect(button.props).toMatchObject({
    icon: 'mappin',
    hidesSharedBackground: true,
    onPress: action.onPress,
  })
})

test('a rounded portrait crops the initials within its larger action target', async () => {
  await render(
    <DrawnNavigationBar
      title="Harbour"
      trailing={[
        {
          id: 'profile',
          label: 'Open profile',
          portrait: { initials: 'MA', cornerRadius: 8 },
          onPress: vi.fn(),
        },
      ]}
    />
  )
  const button = tree.root.findByProps({ testID: 'profile', accessibilityRole: 'button' })
  const mask = button
    .findAllByType('div')
    .find((node) => node.props.style?.overflow === 'hidden')
  expect(mask?.props.style).toMatchObject({ width: 32, height: 32, borderRadius: 8 })
})

test.each([
  [42, 8, 42, 8, 48],
  [56, 0, 56, 0, 60],
  [40, 99, 40, 20, 48],
  [undefined, undefined, 32, 16, 48],
  [0, -2, 32, 0, 48],
  [-5, 6, 32, 6, 48],
  [Number.NaN, Number.NaN, 32, 16, 48],
  [Infinity, Infinity, 32, 16, 48],
] as const)(
  'Android portrait size %s and corner radius %s apply to the photo and initials',
  async (size, cornerRadius, edge, radius, target) => {
    platform.OS = 'android'
    try {
      const open = vi.fn()
      await render(
        <DrawnNavigationBar
          title="Harbour"
          trailing={[
            {
              id: 'profile',
              label: 'Open profile',
              portrait: {
                uri: 'file:///account.png',
                initials: 'MA',
                size,
                cornerRadius,
              },
              onPress: open,
            },
          ]}
        />
      )
      const button = tree.root.findByType('button')
      const image = button.findByType('img')
      const mask = image.parent!.parent!
      expect(mask.props.style).toMatchObject({
        width: edge,
        height: edge,
        overflow: 'hidden',
        borderRadius: radius,
      })
      expect(image.props.style).toMatchObject({ width: '100%', height: '100%' })
      const clipRadius = radius + (target - edge) / 2
      expect(button.parent!.props.style).toMatchObject({
        overflow: 'hidden',
        borderRadius: clipRadius,
      })
      expect(
        Object.assign({}, ...button.props.style({ pressed: true }).flat(2))
      ).toMatchObject({
        width: target,
        height: target,
        minWidth: 48,
        minHeight: 48,
        borderRadius: clipRadius,
      })
      await act(async () => image.props.onError())
      expect(button.findAllByType('img')).toHaveLength(0)
      expect(mask.findByType('span').children).toEqual(['MA'])
      expect(button.props.accessibilityLabel).toBe('Open profile')
      await act(async () => button.props.onPress({}))
      expect(open).toHaveBeenCalledOnce()
    } finally {
      platform.OS = 'ios'
    }
  }
)

test('Android header fits the leading artwork and value beside the account portrait', async () => {
  platform.OS = 'android'
  try {
    await render(
      <DrawnNavigationBar
        title="Harbour"
        trailing={[
          {
            id: 'credits',
            label: '405 credits',
            value: '405',
            icon: <i />,
            onPress: vi.fn(),
          },
          {
            id: 'profile',
            label: 'Account',
            portrait: { initials: 'MA', size: 42 },
            onPress: vi.fn(),
          },
        ]}
      />
    )
    const [pill, profile] = tree.root.findAllByType('button')
    expect(
      Object.assign({}, ...pill.props.style({ pressed: false }).flat(2))
    ).toMatchObject({
      paddingLeft: 6,
      paddingRight: 6,
      gap: 4,
      minWidth: 48,
      minHeight: 48,
    })
    expect(pill.findByType('span').children).toEqual(['405'])
    expect(pill.findAllByType('i')).toHaveLength(1)
    expect(profile.props.accessibilityLabel).toBe('Account')
    const group = tree.root.find(
      (node) =>
        node.type === 'div' &&
        node.findAllByType('button').length === 2 &&
        Object.assign({}, ...[node.props.style].flat()).paddingEnd === 12
    )
    expect(Object.assign({}, ...group.props.style).gap).toBe(10)
  } finally {
    platform.OS = 'ios'
  }
})

test.each([1, 3.12])(
  'Android keeps a fitting portrait pair on one line at a 411 dp width and scale %s',
  async (scale) => {
    platform.OS = 'android'
    platform.width = 411
    try {
      await render(
        <TypographyProvider scale={scale}>
          <DrawnNavigationBar
            title="Lantern Quarter"
            subtitle="Bellhaven"
            titleRole="eyebrow"
            titleMenu={{ id: 'choose', label: 'Location', actions: [action] }}
            leading={[
              { id: 'location', label: 'Location', icon: <i />, onPress: vi.fn() },
            ]}
            trailing={[
              {
                id: 'wallet',
                label: '405 credits',
                value: '405',
                icon: <i />,
                onPress: vi.fn(),
              },
              {
                id: 'profile',
                label: 'Account',
                portrait: { initials: 'MA', size: 42 },
                onPress: vi.fn(),
              },
            ]}
          />
        </TypographyProvider>
      )
      const bar = tree.root.findByType('safe-view' as never).findAllByType('div')[0]
      const group = bar
        .findAllByType('div')
        .find(
          (node) =>
            node.findAllByType('button').length === 2 &&
            node.findAllByType('button').some((child) => child.props.testID === 'wallet')
        )!
      const layout = Object.assign({}, ...group.props.style)
      if (scale > 1) {
        expect(layout).toMatchObject({ flexWrap: 'wrap', flexShrink: 1 })
        return
      }
      const [wallet, profile] = group
        .findAllByType('button')
        .map((child) =>
          Object.assign({}, ...child.props.style({ pressed: false }).flat(2))
        )
      const header = Object.assign({}, ...bar.props.style)
      // The Pixel measures the 405 label at 69 px and the location control at
      // 273 px at 2.625 px/dp. Include title padding and both 48 dp touch targets.
      const pill = Math.max(
        wallet.minWidth,
        wallet.paddingLeft +
          wallet.paddingRight +
          wallet.borderWidth * 2 +
          23 +
          wallet.gap +
          69 / 2.625
      )
      const pair = pill + layout.gap + profile.width + layout.paddingEnd
      const needed =
        header.paddingLeft +
        48 +
        header.gap * 2 +
        273 / 2.625 +
        16 +
        pair +
        header.paddingRight
      expect(Math.ceil(needed)).toBe(330)
      expect(needed).toBeLessThan(platform.width)
      expect(layout).toMatchObject({ flexWrap: 'nowrap', flexShrink: 0 })
    } finally {
      platform.OS = 'ios'
      platform.width = 393
    }
  }
)

test('the title menu, subtitle and balance keep their actions and spoken names in a drawn bar', async () => {
  const choose = vi.fn()
  await render(
    <DrawnNavigationBar
      title="Harbour"
      subtitle="Bellhaven"
      titleMenu={{
        id: 'area',
        label: 'Choose area',
        actions: [
          { id: 'pick', label: 'Pick a place', icon: <span>⌖</span>, onPress: choose },
        ],
      }}
      trailing={[{ id: 'balance', label: '405 credits', value: '405', onPress: vi.fn() }]}
    />
  )
  expect(
    tree.root.findByProps({ accessibilityLabel: '405 credits', testID: 'balance' })
  ).toBeDefined()
  const title = tree.root
    .findAllByType('button')
    .find((node) => node.props.testID === 'area')!
  const heading = title
    .findAllByType('span')
    .find((node) => node.props.accessibilityRole === 'header')
  expect(heading?.children.join('')).toBe('Harbour')
  expect(heading?.parent?.findAllByType('svg')).toHaveLength(1)
  await act(async () => title.props.onPress({}))
  const choice = tree.root
    .findAllByType('button')
    .find((node) => node.props.testID === 'pick')!
  expect(
    choice.findAll((node) => node.children.includes('Pick a place')).length
  ).toBeGreaterThan(0)
  await act(async () =>
    tree.root
      .findAllByType('button')
      .find((node) => node.props.testID === 'pick')!
      .props.onPress({})
  )
  expect(choose).toHaveBeenCalledOnce()
  expect(
    tree.root.findAllByType('button').some((node) => node.props.testID === 'pick')
  ).toBe(false)
})

test.each<'web' | 'android'>(['android', 'web'])(
  'the %s value pill retains its tonal shape through focus and press',
  async (os) => {
    platform.OS = os
    try {
      for (const dark of [false, true]) {
        appearance.dark = dark
        await render(
          <DrawnNavigationBar
            title="Area"
            back={back}
            trailing={[
              { id: 'credits', value: '405', label: '405 credits', onPress: vi.fn() },
            ]}
          />
        )
        const current = tree
        const buttons = current.root.findAllByType('button')
        const pill = buttons.find((button) => button.props.testID === 'credits')!
        const ordinary = buttons.find((button) => button.props.testID === 'back')!
        const style = (button: typeof pill, pressed = false) =>
          Object.assign({}, ...button.props.style({ pressed }).flat(2))
        expect(style(pill)).toMatchObject({
          backgroundColor: '#eee',
          borderColor: 'gray',
          borderWidth: 1,
          borderStyle: 'solid',
          borderRadius: 24,
        })
        expect(style(ordinary)).toMatchObject({
          backgroundColor: 'transparent',
          borderColor: 'transparent',
        })
        expect(style(pill, true).backgroundColor).toBe(os === 'android' ? '#eee' : '#ddd')
        if (os === 'android') {
          expect(pill.props.android_ripple.color).toBe(
            normalizeColor(dark ? 'white' : 'black', 0.1)
          )
          const clip = pill.parent!
          expect(clip.type).toBe('div')
          expect(clip.props.collapsable).toBe(false)
          expect(clip.props.style).toMatchObject({
            borderRadius: style(pill).borderRadius,
            overflow: 'hidden',
            flexShrink: 1,
          })
          expect(clip.findAllByType('button')).toEqual([pill])
          expect(ordinary.parent?.props.style).toMatchObject({
            borderRadius: style(ordinary).borderRadius,
            overflow: 'hidden',
          })
          expect(ordinary.props.android_ripple).toMatchObject({
            borderless: true,
            radius: 24,
          })
        }
        await act(async () => pill.props.onFocus())
        expect(style(pill).borderColor).toBe(dark ? 'white' : 'black')
        expect(style(pill, true).borderColor).toBe(dark ? 'white' : 'black')
        await act(async () => current.unmount())
      }
    } finally {
      appearance.dark = false
      platform.OS = 'ios'
    }
  }
)

test('web search keeps Close in the tab order across the group and restores the editor on dismissal', async () => {
  const focus = vi.fn()
  const change = vi.fn()
  await render(
    <WebSearchField
      value="Saffron"
      label="Search"
      dismissLabel="Close"
      onFocusChange={focus}
      onChangeText={change}
    />
  )
  const group = tree.root.find(
    (node) => node.type === 'div' && !!node.props.onBlurCapture
  )
  const close = () => tree.root.findAllByType('button')
  const editor = { focus: vi.fn(() => group.props.onFocusCapture({ target: editor })) }
  group.props.ref.current = { querySelector: () => editor }
  await act(async () => group.props.onFocusCapture({ target: editor }))
  expect(close()).toHaveLength(1)
  expect(group.props.style.paddingInlineEnd).toBe(16)
  await act(async () => {
    group.props.onBlurCapture({ currentTarget: { contains: () => true } })
    group.props.onFocusCapture({ target: editor })
  })
  expect(close()).toHaveLength(1)
  expect(focus.mock.calls).toEqual([[true]])
  await act(async () =>
    group.props.onBlurCapture({ currentTarget: { contains: () => false } })
  )
  expect(close()).toHaveLength(0)
  await act(async () => group.props.onFocusCapture({ target: editor }))
  await act(async () => close()[0].props.onPress({}))
  expect(editor.focus).toHaveBeenCalledOnce()
  expect(close()).toHaveLength(0)
  expect(group.props.style.paddingInlineEnd).toBe(0)
  expect(focus.mock.calls).toEqual([[true], [false], [true], [false]])
  await act(async () =>
    tree.root.findByType('input').props.onChangeText('Saffron Valley')
  )
  expect(change).toHaveBeenCalledWith('Saffron Valley')
  expect(close()).toHaveLength(1)
  await act(async () =>
    group.props.onKeyDownCapture({
      key: 'Escape',
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    })
  )
  expect(close()).toHaveLength(0)
  expect(editor.focus).toHaveBeenCalledTimes(2)
})

test('focusing a compact search accessory keeps its pointer target stationary through activation', async () => {
  const open = vi.fn()
  await render(
    <WebSearchField
      value=""
      label="Search"
      dismissLabel="Close"
      onChangeText={vi.fn()}
      accessory={{ id: 'ask', label: 'Ask', onPress: open }}
    />
  )
  const group = tree.root.find(
    (node) => node.type === 'div' && !!node.props.onFocusCapture
  )
  const editor = {}
  group.props.ref.current = { querySelector: () => editor }
  await act(async () => group.props.onFocusCapture({ target: {} }))
  expect(group.props.style.paddingInlineEnd).toBe(0)
  expect(tree.root.findAllByType('button')).toHaveLength(1)
  await act(async () => tree.root.findByType('button').props.onPress({}))
  expect(open).toHaveBeenCalledOnce()
})

test('section search keeps its accessory and editor in the same search region at both widths', async () => {
  const onPress = vi.fn()
  try {
    for (const width of [393, 834]) {
      platform.width = width
      await render(
        <WebSearchField
          value="tea"
          label="Search"
          onChangeText={vi.fn()}
          accessory={{ id: 'ask', label: 'Ask', onPress }}
        />
      )
      const region = tree.root.find(
        (node) => node.type === 'div' && node.props.role === 'search'
      )
      expect(region.findByType('input').props.value).toBe('tea')
      const button = region.findByType('button')
      expect(button.props.accessibilityLabel).toBe('Ask')
      await act(async () => button.props.onPress({}))
    }
    expect(onPress).toHaveBeenCalledTimes(2)
  } finally {
    platform.width = 393
  }
})

test('a wide toolbar field offers a shortcut, retains its query and leaves the focus order clear', async () => {
  platform.width = 834
  const change = vi.fn()
  try {
    await render(
      <WebSearchField
        value="Mango"
        label="Search"
        dismissLabel="Close"
        onChangeText={change}
      />
    )
    const editor = tree.root.findByType('input')
    expect(editor.props.type).toBe('search')
    expect(editor.parent?.props.style).toMatchObject({
      width: '24rem',
      maxWidth: '100%',
      minWidth: 0,
    })
    expect(editor.props['aria-keyshortcuts']).toContain('Meta+k')
    expect(tree.root.findByType('kbd').children).toEqual(['/'])
    await act(async () => editor.props.onFocus())
    expect(tree.root.findAllByType('button')).toHaveLength(0)
    const blur = vi.fn()
    editor.props.onKeyDown({
      key: 'Escape',
      preventDefault: vi.fn(),
      currentTarget: { blur },
    })
    expect(blur).toHaveBeenCalledOnce()
    expect(change).not.toHaveBeenCalled()
  } finally {
    platform.width = 393
  }
})

const useAndroidScroll = createNavigationScrollHook(false)

test('a measured rail can extend past its column without a native clipping ancestor', async () => {
  const groups: ScrollGroups = new Set()
  const measure = vi.fn(() => ({ top: 1278, height: 1400 }))
  await act(async () => {
    tree = TestRenderer.create(
      <NavigationScrollGroups.Provider value={groups}>
        <NavigationScrollGroup minimumVisibleHeight={210}>
          <section style={{ marginInline: -22 }}>Movies</section>
        </NavigationScrollGroup>
      </NavigationScrollGroups.Provider>,
      { createNodeMock: () => ({ getBoundingClientRect: measure }) }
    )
  })
  // Only the layout reference may be attached. Native IDs, event handlers
  // or disabling flattening create a new boundary in the accessibility tree.
  const host = tree.root.findByType('section').parent!
  expect(host.type).toBe('div')
  expect(Object.keys(host.props).sort()).toEqual(['children', 'ref'])
  expect(groups.size).toBe(1)
  expect([...groups][0].view.getBoundingClientRect?.()).toEqual({
    top: 1278,
    height: 1400,
  })
  await act(async () => tree.update(<main />))
  expect(groups.size).toBe(0)
})

test.each([
  { name: 'heading and subtitle', top: 1742, height: 485, inset: 21, shift: 203 },
  { name: 'wrapped action', top: 1782, height: 510, inset: 21, shift: 268 },
  { name: 'oversized action', top: 1782, height: 1800, inset: 21, shift: 0 },
  { name: 'whole action', top: 1020, height: 420, inset: 21, shift: 0 },
  { name: 'offscreen action', top: 2045, height: 450, inset: 21, shift: 0 },
  { name: 'departing action', top: 680, height: 450, inset: 21, shift: 0 },
  { name: 'coupon preview', top: 2042, height: 352, minimum: 96, inset: 0, shift: 93 },
  { name: 'departing sliver', top: 66, height: 752, minimum: 96, inset: 0, shift: 53 },
  { name: 'departing preview', top: 109, height: 752, minimum: 96, inset: 0, shift: 0 },
  { name: 'departed preview', top: 13, height: 752, minimum: 96, inset: 0, shift: 0 },
  {
    name: 'two poster actions',
    top: 1909,
    height: 1400,
    minimum: 210,
    inset: 0,
    shift: 74,
  },
])(
  'Android finishes an enlarged forward scroll with a fitting $name',
  async ({ top, height, inset, minimum, shift }) => {
    platform.OS = 'android'
    const scrollTo = vi.fn()
    const ref = {
      current: { scrollTo, getBoundingClientRect: () => ({ top: 765, height: 1280 }) },
    }
    const measure = vi.fn(() => ({ top, height }))
    function Feed() {
      const { scrollViewProps, scrollGroups } = useAndroidScroll(
        ref,
        0,
        undefined,
        'immediate'
      )
      return createElement(
        'main',
        scrollViewProps,
        <NavigationScrollGroups.Provider value={scrollGroups}>
          <NavigationScrollGroup clearance={inset} minimumVisibleHeight={minimum}>
            <span>Read more</span>
          </NavigationScrollGroup>
        </NavigationScrollGroups.Provider>
      )
    }
    try {
      await act(async () => {
        tree = TestRenderer.create(<Feed />, {
          createNodeMock: () => ({ getBoundingClientRect: measure }),
        })
      })
      const pane = tree.root.findByType('main').props
      pane.onScrollBeginDrag(scrollEvent(200))
      pane.onScroll(scrollEvent(558))
      expect(measure).not.toHaveBeenCalled()
      pane.onMomentumScrollEnd(scrollEvent(830))
      expect(measure).toHaveBeenCalledOnce()
      if (shift)
        expect(scrollTo).toHaveBeenCalledWith({ y: 830 + shift, animated: false })
      else expect(scrollTo).not.toHaveBeenCalled()
      // A programmatic correction must not pull the next group into view.
      pane.onMomentumScrollEnd(scrollEvent(830 + shift))
      expect(measure).toHaveBeenCalledOnce()
    } finally {
      platform.OS = 'ios'
    }
  }
)

test.each([
  { name: 'wrapped link', pane: 1280, start: 955, height: 510, clearance: 21 },
  { name: 'category tile', pane: 1185, start: 1046, height: 160, clearance: 0 },
])(
  'Android aligns a $name against the final event during a pending Fabric commit',
  ({ pane, start, height, clearance }) => {
    const offset = 1400
    const host = {
      scrollTop: 0,
      getBoundingClientRect: () => ({ top: 100, height: pane }),
    }
    const view = {
      getBoundingClientRect: () => ({
        top: 100 + start + offset - host.scrollTop,
        height,
      }),
    }
    const groups = new Set([{ view, clearance }])
    // The same physical stop must not depend on which scroll event Fabric
    // had incorporated into the shadow tree when it returned the rectangles.
    for (const committed of [offset - 360, offset - 8, offset, offset + 12]) {
      host.scrollTop = committed
      expect(scrollGroupAdjustment(host, groups, true, offset)).toBe(
        start + height + clearance - pane
      )
    }
  }
)

test.each([true, false])(
  'Android fitting a heading also clears the outgoing Save row, forward=%s',
  (forward) => {
    const pane = { top: 100, height: 1200 }
    const host = { getBoundingClientRect: () => pane }
    function group(start: number, height: number, minimumVisibleHeight?: number) {
      const top = pane.top + (forward ? start : pane.height - start - height)
      const view = { getBoundingClientRect: vi.fn(() => ({ top, height })) }
      return { view, minimumVisibleHeight, clearance: 0 }
    }
    const save = group(8, 96, 96)
    const heading = group(1052, 250)
    const next = group(1340, 128)
    for (const groups of [
      new Set([save, heading, next]),
      new Set([next, heading, save]),
    ]) {
      expect(scrollGroupAdjustment(host, groups, forward, 400)).toBe(forward ? 104 : -104)
    }
    expect(save.view.getBoundingClientRect).toHaveBeenCalledTimes(2)
  }
)

test('Android prepares native stops before the first fling reaches an enlarged row', async () => {
  platform.OS = 'android'
  const scrollTo = vi.fn()
  const host = {
    scrollTo,
    scrollTop: 0,
    getBoundingClientRect: () => ({ top: 303, height: 1185 }),
  }
  const groups: ScrollGroups = new Set()
  for (let i = 0; i < 7; i++) {
    const view = {
      getBoundingClientRect: () => ({
        top: 2028 + 176 * i - host.scrollTop,
        height: 160,
      }),
    }
    groups.add({ view, clearance: 0 })
  }
  function Feed() {
    const { scrollViewProps, scrollGroups } = useAndroidScroll(
      { current: host },
      0,
      undefined,
      'rows'
    )
    return createElement('main', {
      ...scrollViewProps,
      ref: () => {
        for (const row of groups) scrollGroups!.add(row)
      },
    })
  }
  try {
    await act(async () => {
      tree = TestRenderer.create(<Feed />)
    })
    const pane = () => tree.root.findByType('main').props
    expect(pane().snapToOffsets).toBeUndefined()
    await act(async () => pane().onScrollBeginDrag(scrollEvent(0)))
    expect(pane().snapToStart).toBe(false)
    expect(pane().snapToEnd).toBe(false)
    const stops: number[] = pane().snapToOffsets
    // The uncorrected fling stops at 1195, with only 127 of 160 px of the
    // fourth row visible. Native momentum must land on the complete row.
    expect(stops.find((y) => y >= 1195)).toBe(1228)
    for (const y of stops) {
      for (const { view } of groups) {
        const start = view.getBoundingClientRect!().top - 303 - y
        expect(
          start >= 1185 || start + 160 <= 0 || (start >= 0 && start + 160 <= 1185)
        ).toBe(true)
      }
    }
    await act(async () => pane().onMomentumScrollEnd(scrollEvent(1228)))
    expect(scrollTo).not.toHaveBeenCalled()
    expect(pane().snapToOffsets).toBeUndefined()
    host.scrollTop = 1228
    await act(async () => pane().onScrollBeginDrag(scrollEvent(1237)))
    expect(pane().snapToOffsets).toEqual(stops)
    await act(async () => pane().onTouchStartCapture())
    expect(pane().snapToOffsets).toBeUndefined()
    await act(async () => pane().onMomentumScrollEnd(scrollEvent(800)))
    expect(scrollTo).not.toHaveBeenCalled()
  } finally {
    platform.OS = 'ios'
  }
})

test.each(['disabled', 'replaced', 'reduced'] as const)(
  'Android discards stale row stops when alignment is %s during a drag',
  async (change) => {
    platform.OS = 'android'
    const scrollTo = vi.fn()
    const ref = {
      current: {
        scrollTo,
        scrollTop: 0,
        getBoundingClientRect: () => ({ top: 303, height: 1185 }),
      },
    }
    function Feed({ mode }: { mode?: 'rows' | 'immediate' }) {
      const { scrollViewProps, scrollGroups } = useAndroidScroll(ref, 0, undefined, mode)
      return createElement(
        'main',
        scrollViewProps,
        <NavigationScrollGroups.Provider value={scrollGroups}>
          <NavigationScrollGroup>
            <span>Visit</span>
          </NavigationScrollGroup>
        </NavigationScrollGroups.Provider>
      )
    }
    try {
      await act(async () => {
        tree = TestRenderer.create(<Feed mode="rows" />, {
          createNodeMock: () => ({
            getBoundingClientRect: () => ({ top: 2556, height: 160 }),
          }),
        })
      })
      const pane = () => tree.root.findByType('main').props
      await act(async () => pane().onScrollBeginDrag(scrollEvent(0)))
      expect(pane().snapToOffsets).toContain(1228)
      if (change === 'replaced') ref.current = { ...ref.current }
      await act(async () =>
        tree.update(
          <Feed
            mode={
              change === 'replaced'
                ? 'rows'
                : change === 'reduced'
                  ? 'immediate'
                  : undefined
            }
          />
        )
      )
      expect(pane().snapToOffsets).toBeUndefined()
      if (change === 'reduced') {
        await act(async () => pane().onMomentumScrollEnd(scrollEvent(1195)))
        expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 1228, animated: false })
        scrollTo.mockClear()
      }
      await act(async () => tree.update(<Feed mode="rows" />))
      expect(pane().snapToOffsets).toBeUndefined()
      await act(async () => pane().onMomentumScrollEnd(scrollEvent(1195)))
      expect(scrollTo).not.toHaveBeenCalled()
      await act(async () => pane().onScrollBeginDrag(scrollEvent(0)))
      expect(pane().snapToOffsets).toContain(1228)
    } finally {
      platform.OS = 'ios'
    }
  }
)

test('Android leaves tall, missing or widely separated rows freely scrollable', () => {
  const host = { getBoundingClientRect: () => ({ top: 0, height: 300 }) }
  const row = (top: number, height: number) => ({
    view: { getBoundingClientRect: () => ({ top, height }) },
    clearance: 0,
  })
  expect(scrollRowOffsets(host, new Set([row(20, 400)]), 0)).toBeUndefined()
  expect(scrollRowOffsets(host, new Set([row(20, 0)]), 0)).toBeUndefined()
  expect(scrollRowOffsets(host, new Set([row(20, 60), row(990, 60)]), 0)).toBeUndefined()
})

test('a reverse drag aligns the entering edge only until another touch or a return to the top', async () => {
  platform.OS = 'android'
  const scrollTo = vi.fn()
  const ref = {
    current: { scrollTo, getBoundingClientRect: () => ({ top: 100, height: 500 }) },
  }
  function Feed() {
    const { scrollViewProps, scrollGroups, scrollToTop } = useAndroidScroll(
      ref,
      0,
      undefined,
      'animated'
    )
    return createElement(
      'main',
      { ...scrollViewProps, onClick: () => scrollToTop(false) },
      <NavigationScrollGroups.Provider value={scrollGroups}>
        <NavigationScrollGroup clearance={8}>
          <span>Read more</span>
        </NavigationScrollGroup>
      </NavigationScrollGroups.Provider>
    )
  }
  try {
    await act(async () => {
      tree = TestRenderer.create(<Feed />, {
        createNodeMock: () => ({
          getBoundingClientRect: () => ({ top: 80, height: 120 }),
        }),
      })
    })
    const pane = tree.root.findByType('main').props
    pane.onScrollBeginDrag(scrollEvent(480))
    pane.onTouchStartCapture()
    pane.onMomentumScrollEnd(scrollEvent(390))
    expect(scrollTo).not.toHaveBeenCalled()
    pane.onScrollBeginDrag(scrollEvent(480))
    pane.onMomentumScrollEnd(scrollEvent(390))
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 362, animated: true })
    pane.onScrollBeginDrag(scrollEvent(360))
    pane.onClick()
    pane.onMomentumScrollEnd(scrollEvent(200))
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 0, animated: false })
  } finally {
    platform.OS = 'ios'
  }
})

test('Android settles grouped rows after a reader page changes the accessory inset', async () => {
  platform.OS = 'android'
  const frames = new Map<number, () => void>()
  let serial = 0
  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
    frames.set(++serial, callback)
    return serial
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
  function frame() {
    const callbacks = [...frames.values()]
    frames.clear()
    for (const callback of callbacks) callback()
  }
  let end = 1832
  let y = 1705
  const scrollTo = vi.fn()
  const ref = {
    current: { scrollTo, getBoundingClientRect: () => ({ top: 327, height: end - 327 }) },
  }
  const rows = [
    [173, 186],
    [1475, 125],
    [1631, 127],
    [1769, 185],
    [1996, 207],
  ].map(([top, height]) => ({
    view: { getBoundingClientRect: vi.fn(() => ({ top: top + 1705 - y, height })) },
    clearance: 0,
    minimumVisibleHeight: 'full' as const,
  }))
  function Feed() {
    const { scrollGroups, scrollViewProps, alignAfterInsetChange } = useAndroidScroll(
      ref,
      0,
      undefined,
      'immediate'
    )
    for (const row of rows) scrollGroups?.add(row)
    return createElement('main', {
      ...scrollViewProps,
      onClick: () => alignAfterInsetChange(false),
    })
  }
  try {
    await act(async () => {
      tree = TestRenderer.create(<Feed />)
    })
    const pane = tree.root.findByType('main').props
    pane.onScroll(scrollEvent(2200))
    pane.onClick()
    frame()
    pane.onScroll(scrollEvent(y))
    pane.onMomentumScrollEnd(scrollEvent(y))
    frame()
    expect(scrollTo).not.toHaveBeenCalled()
    frame()
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 1504, animated: false })
    for (const row of rows) expect(row.view.getBoundingClientRect).toHaveBeenCalledOnce()
    y = 1504
    end = 2051
    pane.onScroll(scrollEvent(y))
    pane.onClick()
    frame()
    frame()
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 1423, animated: false })
    pane.onClick()
    frame()
    pane.onTouchStartCapture()
    frame()
    expect(scrollTo).toHaveBeenCalledTimes(2)
    pane.onClick()
    await act(async () => tree.update(<main />))
    expect(frames.size).toBe(0)
  } finally {
    vi.unstubAllGlobals()
    platform.OS = 'ios'
  }
})

test('scrolling to the expanded title preserves its adjusted origin after collapse', async () => {
  const ref = { current: { scrollTo: vi.fn() } }
  const onScrollOffset = vi.fn()
  function Screen({ height }: { height: number }) {
    const { scrollViewProps, scrollToTop } = useNavigationScrollToTop(
      ref,
      height,
      onScrollOffset
    )
    return createElement('button', {
      type: 'button',
      ...scrollViewProps,
      onClick: () => scrollToTop(false),
    })
  }
  await act(async () => {
    tree = TestRenderer.create(<Screen height={120} />)
  })
  const view = () => tree.root.findByType('button').props
  expect(view()).toMatchObject({
    contentInsetAdjustmentBehavior: 'automatic',
    scrollToOverflowEnabled: true,
  })
  view().onClick()
  expect(ref.current.scrollTo).toHaveBeenLastCalledWith({ y: -120, animated: false })
  view().onScroll(scrollEvent(-200, 20))
  view().onScroll(scrollEvent(-148))
  view().onScrollBeginDrag(scrollEvent(-148))
  view().onScroll(scrollEvent(-190))
  view().onScroll(scrollEvent(800))
  expect(onScrollOffset).toHaveBeenLastCalledWith(800)
  await act(async () => tree.update(<Screen height={52} />))
  view().onClick()
  expect(ref.current.scrollTo).toHaveBeenLastCalledWith({ y: -148, animated: false })
})

test('only an expanded Android split fades the detail stack beside its fixed sidebar', async () => {
  const { OS, width } = platform
  const NavigationSplitView = (props: React.ComponentProps<typeof NativeSplitView>) =>
    platform.OS === 'web' ? <WebSplitView {...props} /> : <NativeSplitView {...props} />
  const split = (reducedMotion = false, preferCrossFade = false) => (
    <TypographyProvider platform={platform.OS as 'ios' | 'android' | 'web'}>
      <NavigationStackProvider value={hosts}>
        <NavigationSplitView sidebar={<nav />} minimumWidth={960}>
          <NavigationStack
            reducedMotion={reducedMotion}
            preferCrossFade={preferCrossFade}
          />
        </NavigationSplitView>
      </NavigationStackProvider>
    </TypographyProvider>
  )
  const options = () => tree.root.findByType('main').props.screenOptions
  const refresh = async () => tree.update(split())
  try {
    platform.OS = 'android'
    platform.width = 959
    await act(async () => {
      tree = TestRenderer.create(split())
    })
    expect(options().animation).toBe('default')
    platform.width = 960
    await act(refresh)
    expect(options()).toMatchObject({ animation: 'fade', gestureEnabled: true })
    await act(async () => tree.update(split(true)))
    expect(options().animation).toBe('none')
    await act(async () => tree.update(split(true, true)))
    expect(options().animation).toBe('fade')
    for (const os of ['ios', 'web'] as const) {
      platform.OS = os
      await act(refresh)
      expect(options().animation).toBe('default')
    }
  } finally {
    Object.assign(platform, { OS, width })
  }
})

test('the host stack preserves the system back gesture and honors reduced motion', async () => {
  await render(<NavigationStack screens={['home', 'detail']} reducedMotion />)
  expect(tree.root.findByType('main').props.screenOptions).toEqual({
    animation: 'none',
    gestureEnabled: true,
    headerShown: false,
  })
  expect(tree.root.findAllByType('article').map((item) => item.props.name)).toEqual([
    'home',
    'detail',
  ])

  // Inline host objects and hook functions can change between renders.
  // Neither an explicit root stack nor an implicit nested stack may remount.
  const stack = (screens?: readonly string[]) => (
    <TypographyProvider platform="ios">
      <NavigationStackProvider
        value={createStackAdapter({ ...routerHosts, useIsFirstRoute: () => !screens })}
      >
        <NavigationStack screens={screens} reducedMotion />
      </NavigationStackProvider>
    </TypographyProvider>
  )
  await act(async () => tree.update(stack(['home', 'detail'])))
  expect(tree.root.findByType('main').props).toMatchObject({
    activityEnabled: 1,
    screenOptions: { animation: 'none', gestureEnabled: true, headerShown: false },
  })
  expect(tree.root.findAllByType('article').map((item) => item.props.name)).toEqual([
    'home',
    'detail',
  ])
  expect(tree.root.findByType(routerHosts.ThemeProvider).props.value.colors).toBeDefined()
  const navigator = tree.root.findByType('main')
  await act(async () => tree.update(stack()))
  expect(tree.root.findByType('main')).toBe(navigator)
  expect(tree.root.findByType('main').props.screenOptions.gestureEnabled).toBe(true)
  expect(tree.root.findAllByType('article')).toHaveLength(0)
})

test('native large titles and trailing actions preserve the system scroll edge and back controls', async () => {
  await render(
    <NavigationBar title="Collection" largeTitle back={back} trailing={[action, menu]} />
  )
  expect(tree.root.findByType('nav').props).toMatchObject({
    displayMode: undefined,
    hidden: false,
  })
  // UIKit derives each history entry from the previous route's navigation title.
  expect(tree.root.findByType('nav').props.children).toBeUndefined()
  expect(tree.root.findByType('header').props.style).toEqual({})
  expect(tree.root.findByType('h1').props).toMatchObject({
    children: 'Collection',
    large: true,
    style: undefined,
    largeStyle: undefined,
  })
  expect(tree.root.findAllByType('section').map((node) => node.props.placement)).toEqual([
    'right',
  ])
  expect(tree.root.findByType('button').props).toMatchObject({
    icon: 'bookmark.fill',
    selected: true,
    accessibilityLabel: 'Save',
  })
  expect(tree.root.findByType('li').props).toMatchObject({ isOn: true, children: 'Save' })
  tree.root.findByType('li').props.onPress()
  expect(action.onPress).toHaveBeenCalledOnce()
})

test('configured type roles apply to same-style search and leave UIKit fonts unchanged', async () => {
  const options = {
    platform: 'ios' as const,
    bodyFamily: 'Georgia',
    headingFamily: 'Menlo',
    roles: {
      title: { size: 22.8, weight: '600' as const },
      display: { size: 36.85, weight: '800' as const },
      label: { size: 14, weight: '500' as const },
      body: { size: 18, textStyle: 'callout' as const },
    },
  }
  await render(
    <TypographyProvider {...options}>
      <NavigationBar title="Collection" largeTitle trailing={[action, menu]} />
      <NavigationToolbar groups={[[action]]} />
      <DrawnSearchField value="tea" label="Search" onChangeText={vi.fn()} />
    </TypographyProvider>
  )
  expect(tree.root.findByType('h1').props).toMatchObject({
    style: undefined,
    largeStyle: undefined,
  })
  expect(tree.root.findByType('button').props.style).toBeUndefined()
  expect(tree.root.findByType('menu').props.style).toBeUndefined()
  expect(
    tree.root.findByType('NavigationSearchFontView' as never).props.groups[0][0]
  ).toMatchObject({ id: 'save', label: 'Save' })
  const search = tree.root.findByType('input').props
  expect(Object.assign({}, ...search.style)).toMatchObject(
    getTypography('body', options).style
  )
  expect(search.dynamicTypeRamp).toBe('callout')
})

test('a deep-linked first route retains its title and supplied return destination', async () => {
  await render(<NavigationBar title="Collection" back={back} />, true)
  expect(tree.root.findByType('h1').children).toEqual(['Collection'])
  expect(tree.root.findByType('section').props.placement).toBe('left')
  const button = tree.root.findByType('button')
  expect(button.props.icon).toBe('xmark')
  button.props.onPress()
  expect(back.onPress).toHaveBeenCalledOnce()
})

test('a menu control owns its header background and receives presses on each platform', async () => {
  const press = vi.fn()
  const item = {
    id: 'lists',
    control: (
      <button type="button" onClick={press}>
        Lists
      </button>
    ),
  }
  await render(
    <>
      <NavigationBar title="Places" trailing={[item]} />
      <DrawnNavigationBar title="Places" trailing={[item]} />
    </>
  )
  expect(tree.root.findByType('aside').props.hidesSharedBackground).toBe(true)
  const buttons = tree.root.findAllByType('button')
  expect(buttons).toHaveLength(2)
  buttons.forEach((control) => control.props.onClick())
  expect(press).toHaveBeenCalledTimes(2)
})

test('a covered toolbar removes its hit surface and restores its actions after dismissal', async () => {
  function Toolbar({ hidden }: { hidden: boolean }) {
    return (
      <>
        <NavigationToolbar hidden={hidden} groups={[[action]]} />
        <DrawnNavigationToolbar hidden={hidden} groups={[[action]]} />
      </>
    )
  }
  await render(<Toolbar hidden />)
  expect(tree.root.findAllByType('section')).toHaveLength(0)
  expect(tree.root.findAllByType('button')).toHaveLength(0)
  await act(async () => {
    tree.update(
      <NavigationStackProvider value={hosts}>
        <Toolbar hidden={false} />
      </NavigationStackProvider>
    )
  })
  expect(tree.root.findAllByType('button')).toHaveLength(1)
  expect(
    tree.root.findByType('NavigationSearchFontView' as never).props.groups[0][0].id
  ).toBe('save')
})

test('native toolbar groups map onto system items and flexible separating space', async () => {
  const press = vi.fn()
  await render(
    <NavigationToolbar
      groups={[[action], [], [{ ...menu, actions: [{ ...action, onPress: press }] }]]}
    />
  )
  const host = tree.root.findByType('NavigationSearchFontView' as never)
  expect(host.props.groups).toMatchObject([
    [{ id: 'save', label: 'Save', selected: true }],
    [
      {
        id: 'options',
        label: 'Actions',
        actions: [{ id: 'options/save', selected: true }],
      },
    ],
  ])
  expect(host.props.tintColor).toBeUndefined()
  host.props.onNavigationAction({ nativeEvent: { id: 'options/save' } })
  expect(press).toHaveBeenCalledOnce()
})

test.each(['Home', 'الرئيسية', 'Høømëë'])(
  'the system and drawn toolbar expose and activate the localized action %s',
  async (label) => {
    const onPress = vi.fn()
    const groups = [
      [{ id: 'return-home', label, systemImage: 'house' as const, onPress }],
    ]
    await render(
      <>
        <NavigationToolbar groups={groups} />
        <DrawnNavigationToolbar groups={groups} />
      </>
    )
    const system = tree.root.findByType('NavigationSearchFontView' as never)
    const drawn = tree.root.findByType('button')
    expect(system.props.groups).toMatchObject([
      [{ label, systemImage: 'house', id: 'return-home' }],
    ])
    expect(drawn.props).toMatchObject({
      accessibilityLabel: label,
      accessibilityRole: 'button',
      testID: 'return-home',
    })
    await act(async () => {
      system.props.onNavigationAction({ nativeEvent: { id: 'return-home' } })
      drawn.props.onPress()
    })
    expect(onPress).toHaveBeenCalledTimes(2)
  }
)

test('the search controller receives an initial query, edits, external changes and scope dismissal', async () => {
  const onChangeText = vi.fn(),
    onSubmit = vi.fn(),
    onFocusChange = vi.fn()
  const commands = { setText: vi.fn(), blur: vi.fn() }
  const field = (value: string, scope = 'all') => (
    <NavigationStackProvider value={hosts}>
      <NavigationSearchField
        value={value}
        dismissOnChange={scope}
        onChangeText={onChangeText}
        onSubmit={onSubmit}
        onFocusChange={onFocusChange}
        label="Search"
      />
    </NavigationStackProvider>
  )
  await act(async () => {
    tree = TestRenderer.create(field('early'))
  })
  const input = () => tree.root.findByType('input').props
  input().ref.current = commands
  expect(commands.setText.mock.calls).toEqual([['early']])
  expect(input()).toMatchObject({
    placement: undefined,
    allowToolbarIntegration: undefined,
    obscureBackground: undefined,
    hideWhenScrolling: undefined,
  })
  input().onFocus()
  input().onChangeText({ nativeEvent: { text: 'typed' } })
  expect(onChangeText).toHaveBeenCalledWith('typed')
  await act(async () => tree.update(field('typed')))
  expect(commands.setText).toHaveBeenCalledTimes(2)
  await act(async () => tree.update(field('another', 'saved')))
  expect(commands.setText).toHaveBeenLastCalledWith('another')
  expect(commands.blur).toHaveBeenCalledOnce()
  input().onSearchButtonPress({ nativeEvent: { text: 'another' } })
  expect(onSubmit).toHaveBeenCalledWith('another')
  input().onBlur()
  expect(onFocusChange.mock.calls).toEqual([[true], [false]])
})

test('resigns the keyboard on departure and restores the query when native search returns', async () => {
  let focused = true
  const onChangeText = vi.fn()
  const routeHosts = { ...hosts, useIsFocused: () => focused }
  const field = () => (
    <NavigationStackProvider value={routeHosts}>
      <NavigationSearchField
        value="Saffron Orbit"
        label="Search"
        onChangeText={onChangeText}
      />
    </NavigationStackProvider>
  )
  await act(async () => {
    tree = TestRenderer.create(field())
  })
  const input = () => tree.root.findByType('input').props
  const commands = {
    setText: vi.fn(),
    cancelSearch: vi.fn(() => input().onChangeText({ nativeEvent: { text: '' } })),
  }
  input().ref.current = commands
  commands.setText.mockClear()
  focused = false
  await act(async () => tree.update(field()))
  expect(commands.cancelSearch).toHaveBeenCalledOnce()
  expect(onChangeText).not.toHaveBeenCalled()
  focused = true
  await act(async () => tree.update(field()))
  expect(commands.setText.mock.calls).toEqual([['Saffron Orbit']])
  input().onFocus()
  expect(commands.setText).toHaveBeenCalledTimes(2)
})

test('drawn header, group and search retain accessible controls and menu activation', async () => {
  await render(
    <>
      <DrawnNavigationBar title="Collection" back={back} trailing={[menu]} />
      <DrawnNavigationToolbar groups={[[action]]} />
      <DrawnSearchField value="Find" label="Search" onChangeText={action.onPress} />
    </>
  )
  const button = (label: string) =>
    tree.root
      .findAllByType('button')
      .find((item) => item.props.accessibilityLabel === label)!
  expect(button('Return to library').props.testID).toBe('back')
  await act(async () => button('Actions').props.onPress())
  expect(button('Actions').props.accessibilityState.expanded).toBe(true)
  await act(async () => button('Save').props.onPress())
  expect(button('Actions').props.accessibilityState.expanded).toBe(false)
  expect(tree.root.findByType('input').props).toMatchObject({
    value: 'Find',
    accessibilityLabel: 'Search',
    returnKeyType: 'search',
  })
})

test('pre-glass iOS uses UIKit navigation, toolbar and search hosts', async () => {
  vi.resetModules()
  Object.assign(platform, { OS: 'ios', Version: '18.6' })
  try {
    const stack =
      await import('../../../packages/ui/src/components/navigation/navigation-bar/stack.native')
    expect(stack.usesSystemNavigationBar).toBe(true)
    const ref = { current: { scrollTo: vi.fn() } }
    function Scroll() {
      const { scrollViewProps, scrollToTop } = stack.useNavigationScrollToTop(ref, 120)
      return createElement('main', { ...scrollViewProps, onClick: () => scrollToTop() })
    }
    await act(async () => {
      tree = TestRenderer.create(
        <stack.NavigationStackProvider value={hosts}>
          <Scroll />
          <stack.NavigationBar title="Archive" back={back} />
          <stack.NavigationToolbar groups={[[action]]} />
          <stack.NavigationSearchField label="Search" value="" onChangeText={vi.fn()} />
        </stack.NavigationStackProvider>
      )
    })
    const scroll = tree.root.findByType('main').props
    expect(scroll.scrollToOverflowEnabled).toBe(true)
    scroll.onScroll(scrollEvent(-148))
    scroll.onClick()
    expect(ref.current.scrollTo).toHaveBeenCalledWith({ y: -148, animated: true })
    expect(tree.root.findByType('nav').props.displayMode).toBeUndefined()
    expect(tree.root.findByType('h1').children).toEqual(['Archive'])
    expect(tree.root.findByType('input').props.placement).toBeUndefined()
    expect(
      tree.root.findByType('NavigationSearchFontView' as never).props.groups[0][0]
    ).toMatchObject({ label: 'Save', id: 'save' })
  } finally {
    platform.Version = '26.2'
  }
})

test.each([['android', '35']])(
  '%s %s uses Material navigation, toolbar and search controllers',
  async (OS, Version) => {
    vi.resetModules()
    Object.assign(platform, { OS, Version })
    try {
      const stack =
        await import('../../../packages/ui/src/components/navigation/navigation-bar/stack.native')
      expect(stack.usesSystemNavigationBar).toBe(true)
      const ref = { current: { scrollTo: vi.fn() } }
      function Scroll() {
        const { scrollViewProps, scrollToTop } = stack.useNavigationScrollToTop(ref, 120)
        return createElement('main', { ...scrollViewProps, onClick: () => scrollToTop() })
      }
      await act(async () => {
        tree = TestRenderer.create(
          <>
            <Scroll />
            <stack.NavigationBar title="Archive" back={back} />
            <stack.NavigationToolbar groups={[[action]]} />
            <stack.NavigationSearchField
              label="Search"
              testID="query"
              value=""
              onChangeText={vi.fn()}
            />
          </>
        )
      })
      const scroll = tree.root.findByType('main').props
      expect(scroll.scrollToOverflowEnabled).toBe(false)
      scroll.onScroll(scrollEvent(-148))
      scroll.onClick()
      expect(ref.current.scrollTo).toHaveBeenCalledWith({ y: 0, animated: true })
      const views = tree.root
        .findAllByType('section')
        .map((node) => node.props.configuration)
      expect(views).toMatchObject([
        { kind: 'bar', title: 'Archive', back: { id: 'back' } },
        { kind: 'toolbar', back: { id: 'save' }, items: [] },
        { kind: 'search', testID: 'query' },
      ])
      expect(tree.root.findAllByType('section')[2].props.testID).toBeUndefined()
      expect(tree.root.findAllByType('button')).toHaveLength(0)
    } finally {
      Object.assign(platform, {
        OS: 'ios',
        Version: '26.2',
        width: 393,
      })
    }
  }
)

test('Android refreshes a plain header after side navigation moves and preserves mounted editors', async () => {
  platform.OS = 'android'
  const bar = (left: number, editing: boolean) => (
    <SafeAreaInsetsContext.Provider value={{ left, right: 0, top: 24, bottom: 0 }}>
      <DrawnNavigationBar
        title="معرض المكوّنات"
        back={back}
        trailing={editing ? [{ id: 'field', control: <input /> }] : undefined}
      />
    </SafeAreaInsetsContext.Provider>
  )
  try {
    await act(async () => {
      tree = TestRenderer.create(bar(0, false))
    })
    const edge = () => tree.root.findByType('safe-view' as never)
    const initial = edge()
    await act(async () => tree.update(bar(48, false)))
    const landscape = edge()
    expect(landscape).not.toBe(initial)
    await act(async () => tree.update(bar(0, false)))
    expect(edge()).not.toBe(landscape)
    expect(edge().props.edges).toEqual(['left', 'right'])
    await act(async () => tree.update(bar(48, true)))
    const editor = tree.root.findByType('input')
    await act(async () => tree.update(bar(0, true)))
    expect(tree.root.findByType('input')).toBe(editor)
  } finally {
    platform.OS = 'ios'
  }
})

test('Android reserves the measured status inset on the very first header layout and follows its provider', async () => {
  platform.OS = 'android'
  const header = (top: number) => (
    <SafeAreaInsetsContext.Provider value={{ top, right: 0, bottom: 24, left: 0 }}>
      <DrawnNavigationBar title="Amber Window" back={back} />
    </SafeAreaInsetsContext.Provider>
  )
  try {
    await act(async () => {
      tree = TestRenderer.create(header(48))
    })
    const edge = tree.root.findByType('safe-view' as never)
    const style = () => Object.assign({}, ...edge.props.style)
    expect(style().paddingTop).toBe(48)
    expect(edge.props.edges).toEqual(['left', 'right'])
    await act(async () => tree.update(header(0)))
    expect(style().paddingTop).toBe(0)
    await act(async () => tree.update(header(22)))
    expect(style().paddingTop).toBe(22)
  } finally {
    platform.OS = 'ios'
  }
})

test.each([
  [24, 54, 54],
  [64, 54, 64],
  [0, 42.5, 42.5],
  [24, 0, 24],
  [24, -10, 24],
  [24, Number.NaN, 24],
  [24, Infinity, 24],
  [-2, 0, 0],
] as const)(
  'Android takes the larger of status inset %s and minimum %s once',
  async (top, minimum, expected) => {
    platform.OS = 'android'
    try {
      await render(
        <SafeAreaInsetsContext.Provider value={{ top, right: 0, bottom: 0, left: 0 }}>
          <DrawnNavigationBar title="Harbour" minimumTopInset={minimum} />
        </SafeAreaInsetsContext.Provider>
      )
      const edge = tree.root.findByType('safe-view' as never)
      expect(edge.props.edges).toEqual(['left', 'right'])
      expect(Object.assign({}, ...edge.props.style).paddingTop).toBe(expected)
    } finally {
      platform.OS = 'ios'
    }
  }
)

test('Android keeps native top-edge protection when no inset provider is mounted', async () => {
  platform.OS = 'android'
  try {
    await render(<DrawnNavigationBar title="Harbour" minimumTopInset={54} />)
    const edge = tree.root.findByType('safe-view' as never)
    expect(edge.props.edges).toEqual(['top', 'left', 'right'])
    expect(Object.assign({}, ...edge.props.style).paddingTop).toBeUndefined()
  } finally {
    platform.OS = 'ios'
  }
})

test('drawn bars own just their screen edges and theme the header, search, and payment action', async () => {
  await render(
    <>
      <DrawnNavigationBar title="Amber Window" back={back} />
      <DrawnSearchField value="" label="Find a venue" onChangeText={vi.fn()} />
      <DrawnNavigationToolbar
        groups={[[{ id: 'checkout', label: 'Pay bill', onPress: vi.fn() }]]}
      />
    </>
  )
  const edges = tree.root.findAllByType('safe-view' as never)
  expect(edges.map((edge) => edge.props.edges)).toEqual([
    ['top', 'left', 'right'],
    ['bottom', 'left', 'right'],
  ])
  const title = tree.root
    .findAllByType('span')
    .find((node) => node.children[0] === 'Amber Window')!
  expect(Object.assign({}, ...title.props.style.filter(Boolean))).toMatchObject({
    fontSize: 22,
    color: 'black',
    fontFamily: 'System',
  })
  const input = tree.root.findByType('input')
  expect(Object.assign({}, ...input.props.style)).toMatchObject({
    minHeight: 52,
    borderColor: 'gray',
  })
  await act(async () => input.props.onFocus())
  expect(Object.assign({}, ...input.props.style)).toMatchObject({ borderColor: 'black' })
  const pay = tree.root
    .findAllByType('button')
    .find((node) => node.props.testID === 'checkout')!
  const appearance = (pressed = false) =>
    Object.assign({}, ...pay.props.style({ pressed }).flat(2))
  expect(appearance()).toMatchObject({
    backgroundColor: 'black',
    minWidth: 112,
    minHeight: 48,
    opacity: 1,
  })
  expect(appearance(true).opacity).toBeLessThan(1)
  await act(async () => pay.props.onHoverIn())
  expect(appearance().opacity).toBeLessThan(1)
  await act(async () => pay.props.onFocus())
  expect(appearance().borderColor).toBe('black')
  expect(Object.assign({}, ...pay.findByType('span').props.style.flat())).toMatchObject({
    color: 'white',
    fontFamily: 'System',
  })
})

test.each([false, true])(
  'the focused Material search hint uses enabled secondary ink in dark appearance %s',
  async (dark) => {
    appearance.dark = dark
    try {
      for (const os of ['android', 'web'] as const) {
        platform.OS = os
        await render(
          <DrawnSearchField value="" label="Find a venue" onChangeText={vi.fn()} />
        )
        const current = tree
        const input = current.root.findByType('input')
        await act(async () => input.props.onFocus())
        expect(input.props.placeholderTextColor).toBe(
          os === 'android' ? normalizeColor(dark ? 'white' : 'black', 0.78) : 'gray'
        )
        expect(Object.assign({}, ...input.props.style)).toMatchObject({
          color: dark ? 'white' : 'black',
        })
        await act(async () => current.unmount())
      }
    } finally {
      appearance.dark = false
      platform.OS = 'ios'
    }
  }
)

test.each(['', 'Saffron'])(
  'Android search keeps its dismiss action during forward and reverse focus transfers for %j',
  async (value) => {
    platform.OS = 'android'
    vi.useFakeTimers()
    try {
      const change = vi.fn()
      const commands: string[] = []
      await act(async () => {
        tree = TestRenderer.create(
          <DrawnSearchField
            value={value}
            onChangeText={change}
            label="Search"
            dismissLabel="Close"
          />,
          {
            createNodeMock: (element) =>
              element.type === 'input'
                ? {
                    focus: () => commands.push('focus'),
                    blur: () => commands.push('blur'),
                  }
                : null,
          }
        )
      })
      const input = tree.root.findByType('input')
      const close = () => tree.root.findByType('button')
      await act(async () => input.props.onFocus())
      await act(async () => input.props.onBlur())
      await act(async () => close().props.onFocus())
      await act(async () => {
        vi.advanceTimersByTime(32)
      })
      expect(close().props.accessibilityLabel).toBe('Close')
      await act(async () => close().props.onBlur())
      await act(async () => input.props.onFocus())
      await act(async () => {
        vi.advanceTimersByTime(32)
      })
      expect(close().props.accessibilityLabel).toBe('Close')
      await act(async () => input.props.onKeyPress({ nativeEvent: { key: 'Escape' } }))
      expect(tree.root.findAllByType('button')).toHaveLength(0)
      await act(async () => input.props.onFocus())
      await act(async () => input.props.onBlur())
      await act(async () => close().props.onFocus())
      await act(async () => close().props.onBlur())
      await act(async () => {
        vi.advanceTimersByTime(32)
      })
      expect(tree.root.findAllByType('button')).toHaveLength(0)
      await act(async () => input.props.onFocus())
      await act(async () => close().props.onPress({}))
      expect(tree.root.findAllByType('button')).toHaveLength(0)
      expect(commands).toEqual(['blur', 'blur'])
      await act(async () => input.props.onFocus())
      await act(async () => input.props.onBlur())
      await act(async () => close().props.onFocus())
      await act(async () => close().props.onPress({}))
      expect(commands.slice(-2)).toEqual(['focus', 'blur'])
      await act(async () => input.props.onFocus())
      expect(tree.root.findAllByType('button')).toHaveLength(0)
      expect(change).not.toHaveBeenCalled()
      expect(input.props.value).toBe(value)
      if (value) {
        await act(async () => input.props.onChangeText(value + 'x'))
        expect(change).toHaveBeenCalledWith(value + 'x')
      } else {
        await act(async () => input.props.onPressIn())
      }
      expect(close().props.accessibilityLabel).toBe('Close')
    } finally {
      vi.useRealTimers()
      platform.OS = 'ios'
    }
  }
)

test('Android search resumes on a fresh keyboard visit after Close restores the editor', async () => {
  platform.OS = 'android'
  vi.useFakeTimers()
  try {
    const focus = vi.fn()
    await render(
      <DrawnSearchField
        value="Saffron"
        label="Search"
        dismissLabel="Close"
        onChangeText={vi.fn()}
        onFocusChange={focus}
      />
    )
    const editor = tree.root.findByType('input')
    await act(async () => editor.props.onFocus())
    const close = tree.root.findByType('button')
    await act(async () => editor.props.onBlur())
    await act(async () => close.props.onFocus())
    await act(async () => close.props.onPress({}))
    // The native field takes focus when its sibling leaves the tree.
    await act(async () => editor.props.onFocus())
    expect(tree.root.findAllByType('button')).toHaveLength(0)
    await act(async () => editor.props.onBlur())
    await act(async () => {
      vi.advanceTimersByTime(32)
    })
    // Tab back without a touch event or an edit to the query.
    await act(async () => editor.props.onFocus())
    expect(tree.root.findByType('button').props.accessibilityLabel).toBe('Close')
    expect(editor.props.value).toBe('Saffron')
    expect(focus.mock.calls).toEqual([[true], [false], [true]])
  } finally {
    vi.useRealTimers()
    platform.OS = 'ios'
  }
})

test('Android search ends one editing session when scope changes with Close focused', async () => {
  platform.OS = 'android'
  vi.useFakeTimers()
  try {
    const focus = vi.fn()
    const field = (scope: string) => (
      <DrawnSearchField
        value="Saffron"
        label="Search"
        dismissLabel="Close"
        dismissOnChange={scope}
        onChangeText={vi.fn()}
        onFocusChange={focus}
      />
    )
    await act(async () => {
      tree = TestRenderer.create(field('all'))
    })
    const editor = tree.root.findByType('input')
    await act(async () => editor.props.onFocus())
    await act(async () => editor.props.onBlur())
    const close = tree.root.findByType('button')
    await act(async () => close.props.onFocus())
    // A quick reverse transfer stays within the same editing session.
    await act(async () => {
      close.props.onBlur()
      editor.props.onFocus()
      editor.props.onBlur()
      close.props.onFocus()
    })
    await act(async () => tree.update(field('venues')))
    await act(async () => {
      vi.advanceTimersByTime(32)
    })
    expect(tree.root.findAllByType('button')).toHaveLength(0)
    expect(editor.props.value).toBe('Saffron')
    expect(focus.mock.calls).toEqual([[true], [false]])
  } finally {
    vi.useRealTimers()
    platform.OS = 'ios'
  }
})

test('drawn Back follows the route direction when it differs from the device', async () => {
  await render(
    <NavigationDirection.Provider value="rtl">
      <DrawnNavigationBar title="Venue" back={back} />
    </NavigationDirection.Provider>
  )
  expect(tree.root.findByType('path').props.d).toBe('M4 12h16m-7-7 7 7-7 7')
})

test('Android navigation keeps enabled ink opaque and uses a single Material press layer', async () => {
  platform.OS = 'android'
  try {
    for (const dark of [false, true]) {
      appearance.dark = dark
      await render(
        <>
          <DrawnNavigationBar title="Dining" back={back} />
          <DrawnNavigationToolbar
            groups={[[{ id: 'checkout', label: 'Pay bill', onPress: vi.fn() }]]}
          />
        </>
      )
      const buttons = tree.root.findAllByType('button')
      const checkout = buttons.find((b) => b.props.testID === 'checkout')!
      const backButton = buttons.find((b) => b.props.testID === 'back')!
      const fill = dark ? 'white' : 'black'
      const ink = dark ? 'black' : 'white'
      for (const [button, background, foreground] of [
        [checkout, fill, ink],
        [backButton, 'transparent', fill],
      ] as const) {
        expect(button.props.android_ripple.color).toBe(normalizeColor(foreground, 0.1))
        for (const pressed of [false, true]) {
          const style = Object.assign({}, ...button.props.style({ pressed }).flat(2))
          expect(style).toMatchObject({ backgroundColor: background, opacity: 1 })
        }
      }
      expect(
        Object.assign({}, ...checkout.findByType('span').props.style.flat()).color
      ).toBe(ink)
    }
  } finally {
    appearance.dark = false
    platform.OS = 'ios'
  }
})

test('a section may replace the system back item with its category switcher', async () => {
  await render(<NavigationBar title="Directory" hideBackButton leading={[menu]} />)
  expect(tree.root.findByType('nav').props.hidden).toBe(true)
  expect(tree.root.findByType('menu').props.accessibilityLabel).toBe(menu.label)
})

test('a media header preserves its destination name while its visual title is absent', async () => {
  let focused = true
  const routeHosts = { ...hosts, useIsFocused: () => focused }
  const bar = (compact: boolean, foregroundColor?: string) => (
    <TypographyProvider platform="ios">
      <NavigationStackProvider value={routeHosts}>
        <NavigationBar
          title={compact ? 'Riverside' : ''}
          historyTitle="Riverside"
          foregroundColor={foregroundColor}
          back={back}
          trailing={[
            { id: 'save', control: <button type="button">Save</button> },
            { id: 'share', control: <button type="button">Share</button> },
          ]}
        />
      </NavigationStackProvider>
    </TypographyProvider>
  )
  await act(() => {
    tree = TestRenderer.create(bar(false))
  })
  const title = tree.root.findByType('h1')
  const [save, share] = tree.root.findAllByType('aside')
  const update = (compact: boolean, tint?: string) =>
    act(() => tree.update(bar(compact, tint)))
  for (const [compact, tint, style] of [
    [true, undefined, undefined],
    [false, '#123456', { color: 'transparent' }],
    [true, '#123456', { color: '#123456' }],
    [false, undefined, { color: 'transparent' }],
  ] as const) {
    await update(compact, tint)
    // Expo adds a center header subview only for an asChild title.
    expect(tree.root.findByType('h1')).toBe(title)
    expect(title.props.asChild).toBeUndefined()
    expect(title.props.children).toBe(compact ? 'Riverside' : '')
    expect(title.props.style).toEqual(style)
    expect(title.props.largeStyle).toEqual(style)
    expect(title.props.large).toBe(false)
    const controls = tree.root.findAllByType('aside')
    expect(controls).toHaveLength(2)
    expect(controls[0]).toBe(save)
    expect(controls[1]).toBe(share)
    expect(tree.root.findByType('article').props.options).toEqual({ title: 'Riverside' })
    expect(tree.root.findByType('nav').props.children).toBeUndefined()
  }
  focused = false
  await update(false)
  expect(title.props.children).toBe('Riverside')
  expect(title.props.style).toEqual({ color: 'transparent' })
  focused = true
  await update(false)
  expect(title.props.children).toBe('')
  expect(title.props.asChild).toBeUndefined()
})

test('a mounted system stack leaves the global screen synchronization policy untouched', async () => {
  await render(<NavigationStack screens={['detail']} />)
  expect(tree.root.findByType('main').props.activityEnabled).toBe(1)
  expect(screenFlags.experiment).toEqual({
    synchronousHeaderSubviewUpdatesEnabled: true,
    synchronousHeaderConfigUpdatesEnabled: true,
    synchronousScreenUpdatesEnabled: true,
  })
})

test('a visible native title also names the route in navigation history', async () => {
  await render(<NavigationBar title="Showtimes" subtitle="Saturday" back={back} />)
  expect(tree.root.findByType('article').props.options).toEqual({ title: 'Showtimes' })
  expect(tree.root.findByType('h1').props.children).toBe('Showtimes')
})

test('a page title wraps both native text roles and retains the system history and actions', async () => {
  platform.fontScale = 3.12
  const title = 'The Last Lantern'
  const subtitle = 'قصر النحاس، صالة العرض الرئيسية في وسط المدينة'
  await render(
    <NavigationBar
      title={title}
      subtitle={subtitle}
      titleRole="label"
      titlePlacement="content"
      back={back}
      trailing={[action]}
    />
  )
  expect(tree.root.findByType('article').props.options).toEqual({ title })
  expect(tree.root.findByType('h1').props).toMatchObject({ large: true, children: title })
  expect(
    tree.root.findByType('NavigationItemTitleView' as never).props.details.subtitle
  ).toBe(subtitle)
  expect(tree.root.findAllByType('span')).toHaveLength(0)
  expect(tree.root.findByType('button').props.accessibilityLabel).toBe(action.label)
})

test('a pushed media route preserves the UIKit back item and its gesture', async () => {
  const dismiss = vi.fn()
  await render(
    <NavigationBar
      title="Film"
      back={{ ...back, systemImage: 'chevron.down', onPress: dismiss }}
    />
  )
  expect(tree.root.findByType('nav').props.hidden).toBe(false)
  expect(tree.root.findAllByType('button')).toHaveLength(0)
  expect(dismiss).not.toHaveBeenCalled()
})

test('the cross-fade preference replaces spatial navigation without disabling interactive back', async () => {
  await render(<NavigationStack screens={['detail']} reducedMotion preferCrossFade />)
  expect(tree.root.findByType('main').props.screenOptions).toMatchObject({
    animation: 'fade',
    gestureEnabled: true,
  })
})

test('a narrow search region allows its accessory to wrap below the readable editor', async () => {
  platform.width = 196
  try {
    await render(
      <WebSearchField
        value=""
        label="Search"
        onChangeText={vi.fn()}
        accessory={{ id: 'ask', label: 'Ask Outing', onPress: vi.fn() }}
      />
    )
    const input = tree.root.findByType('input')
    expect(input.props.style.minWidth).toBe('min(100%, 8ch)')
    expect(input.parent?.props.style.flexWrap).toBe('wrap')
  } finally {
    platform.width = 393
  }
})

test('a wide toolbar orders the visible Back action before the page heading', async () => {
  platform.OS = 'web'
  platform.width = 1440
  try {
    await render(
      <DrawnNavigationBar
        title="Gallery"
        back={back}
        columnStyle={{ maxWidth: 1120 }}
        trailing={[action]}
      />
    )
    const content = tree.root.findAll(
      (node) => node.props.testID === back.id || node.props.accessibilityRole === 'header'
    )
    const firstBack = content.findIndex((node) => node.props.testID === back.id)
    expect(firstBack).toBeGreaterThanOrEqual(0)
    expect(
      content.findIndex((node) => node.props.accessibilityRole === 'header')
    ).toBeGreaterThan(firstBack)
  } finally {
    platform.OS = 'ios'
    platform.width = 393
  }
})

test('a very narrow detail toolbar reserves a line for its heading and subtitle', async () => {
  platform.OS = 'web'
  platform.width = 196
  try {
    await render(
      <DrawnNavigationBar
        title="The Last Lantern"
        titleRole="label"
        subtitle="The Copper Palace, Palm Crossing"
        back={back}
        trailing={[action]}
      />
    )
    const heading = tree.root.findByProps({ accessibilityRole: 'header' })
    expect(Object.assign({}, ...heading.parent!.props.style)).toMatchObject({
      flexBasis: '100%',
    })
  } finally {
    platform.OS = 'ios'
    platform.width = 393
  }
})

test('Android search places the magnifier and command in the editor and restores it after Close', async () => {
  platform.OS = 'android'
  try {
    const ask = vi.fn()
    await render(
      <DrawnSearchField
        value=""
        label="Search"
        placeholder="Search nearby venues"
        onChangeText={vi.fn()}
        dismissLabel="Close"
        accessory={{ id: 'ask', label: 'Ask', icon: <i />, onPress: ask }}
      />
    )
    const editor = tree.root.findByType('input')
    const field = editor.parent!
    expect(field.findByType('svg').props['aria-hidden']).toBe(true)
    const command = () => field.findByType('button')
    expect(command().props.testID).toBe('ask')
    expect(command().props.accessibilityLabel).toBe('Ask')
    expect(command().findByType('span').children).toEqual(['Ask'])
    await act(async () => command().props.onPress({}))
    expect(ask).toHaveBeenCalledOnce()
    await act(async () => editor.props.onFocus())
    expect(
      tree.root.findAllByType('button').map((x) => x.props.accessibilityLabel)
    ).toEqual(['Close'])
    await act(async () => tree.root.findByType('button').props.onPress({}))
    expect(command().props.testID).toBe('ask')
    expect(tree.root.findByType('input')).toBe(editor)
  } finally {
    platform.OS = 'ios'
  }
})

test.each(['stacked', 'integrated'] as const)(
  'Android %s search keeps full-sized contacts and styles the section row independently',
  async (placement) => {
    platform.OS = 'android'
    const stacked = placement === 'stacked'
    try {
      const ask = vi.fn()
      await render(
        <DrawnSearchField
          placement={placement}
          backgroundColor="#301825"
          foregroundColor="#f8f1ff"
          label="Search"
          value=""
          onChangeText={vi.fn()}
          dismissLabel="Close"
          accessory={{ id: 'ask', label: 'Ask', icon: <i />, onPress: ask }}
        />
      )
      const editor = tree.root.findByType('input')
      const field = editor.parent!
      const row = field.parent!
      const rowStyle = Object.assign({}, ...[row.props.style].flat())
      expect(rowStyle).toMatchObject({
        paddingLeft: stacked ? 24 : 16,
        paddingRight: stacked ? 24 : 16,
        paddingTop: stacked ? 4 : 6,
        paddingBottom: stacked ? 16 : 6,
      })
      expect(rowStyle.backgroundColor).toBe(stacked ? '#301825' : undefined)
      const surface = () => Object.assign({}, ...field.props.style)
      expect(surface()).toMatchObject({
        minHeight: stacked ? 48 : 52,
        borderWidth: stacked ? 0 : 2,
      })
      expect(Object.assign({}, ...editor.props.style).minHeight).toBe(48)
      const command = field.findByType('button')
      expect(
        Object.assign({}, ...command.props.style({ pressed: false }).flat(2))
      ).toMatchObject({
        minWidth: 48,
        minHeight: 48,
      })
      if (stacked) {
        expect(surface()).toMatchObject({ outlineWidth: 1, outlineOffset: -1 })
        const plate = command.findByType('i').parent!
        expect(plate.type).toBe('div')
        expect(plate.props.pointerEvents).toBe('none')
        expect(Object.assign({}, ...plate.props.style)).toMatchObject({
          borderRadius: 24,
          minHeight: 32,
          backgroundColor: normalizeColor('black', 0.12),
        })
      } else {
        expect(command.findByType('i').parent).toBe(command)
      }
      await act(async () => command.props.onPress({}))
      expect(ask).toHaveBeenCalledOnce()
      await act(async () => editor.props.onFocus())
      const close = tree.root.findByType('button')
      expect(close.props.accessibilityLabel).toBe('Close')
      expect(
        Object.assign({}, ...close.findByType('span').props.style.flat()).color
      ).toBe(stacked ? '#f8f1ff' : 'black')
      if (stacked) {
        expect(surface()).toMatchObject({
          outlineWidth: 2,
          outlineOffset: -2,
          outlineColor: 'black',
        })
      }
    } finally {
      platform.OS = 'ios'
    }
  }
)

test.each(['stacked', 'integrated'] as const)(
  'Android %s search clips the keyboard highlight without constraining a text action to a circle',
  async (placement) => {
    platform.OS = 'android'
    try {
      await render(
        <DrawnSearchField
          placement={placement}
          foregroundColor="#f8f1ff"
          label="Search"
          value="Saffron"
          onChangeText={vi.fn()}
          dismissLabel="Close"
        />
      )
      const editor = tree.root.findByType('input')
      await act(async () => editor.props.onFocus())
      const close = tree.root.findByType('button')
      await act(async () => close.props.onFocus())
      const face = Object.assign({}, ...close.props.style({ pressed: false }).flat(2))
      expect(face).toMatchObject({
        minHeight: 48,
        minWidth: 48,
        flexShrink: 1,
        borderWidth: 2,
        borderColor: placement === 'stacked' ? '#f8f1ff' : 'black',
        borderRadius: 24,
      })
      expect(face.width).toBeUndefined()
      expect(close.props.android_ripple.borderless).not.toBe(true)
      const mask = close.parent!
      expect(mask.type).toBe('div')
      expect(mask.props.collapsable).toBe(false)
      expect(mask.props.style).toMatchObject({
        overflow: 'hidden',
        borderRadius: face.borderRadius,
        flexShrink: 1,
      })
      expect(mask.findAllByType('button')).toEqual([close])
    } finally {
      platform.OS = 'ios'
    }
  }
)

test.each(['stacked', 'integrated'] as const)(
  'Android %s search reserves a working editor beside a long translated dismissal',
  async (placement) => {
    platform.OS = 'android'
    platform.width = 320
    platform.fontScale = 2
    try {
      const dismissLabel = 'Schließen und zur Ergebnisliste zurückkehren'
      await render(
        <DrawnSearchField
          placement={placement}
          label="Suchen"
          value="Saffron"
          onChangeText={vi.fn()}
          dismissLabel={dismissLabel}
        />
      )
      const editor = tree.root.findByType('input')
      const field = editor.parent!
      const readStyle = () => Object.assign({}, ...field.props.style)
      expect(readStyle().minWidth).toBe(0)
      await act(async () => editor.props.onFocus())
      const style = readStyle()
      const chrome =
        style.paddingStart +
        field.findByType('svg').props.width +
        style.gap +
        style.paddingEnd +
        2 * style.borderWidth
      expect(style.minWidth - chrome).toBeGreaterThanOrEqual(48)
      const close = tree.root.findByType('button')
      expect(close.props.accessibilityLabel).toBe(dismissLabel)
      expect(close.findByType('span').props.numberOfLines).toBeUndefined()
      expect(close.parent!.props.style.flexShrink).toBe(1)
      await act(async () => close.props.onPress({}))
      expect(readStyle().minWidth).toBe(0)
      expect(editor.props.value).toBe('Saffron')
    } finally {
      platform.width = 393
      platform.OS = 'ios'
    }
  }
)

test.each(['return', 'search', undefined] as const)(
  'Android search respects the requested %s key and submits the query once',
  async (submitKey) => {
    platform.OS = 'android'
    const submit = vi.fn()
    const change = vi.fn()
    try {
      await render(
        <DrawnSearchField
          value="Saffron Orbit"
          submitKey={submitKey}
          label="Search"
          onChangeText={change}
          onSubmit={submit}
        />
      )
      const editor = tree.root.findByType('input')
      expect(editor.props.returnKeyType).toBe(submitKey === 'return' ? 'none' : 'search')
      await act(async () =>
        editor.props.onSubmitEditing({ nativeEvent: { text: editor.props.value } })
      )
      expect(submit.mock.calls).toEqual([['Saffron Orbit']])
      expect(change).not.toHaveBeenCalled()
    } finally {
      platform.OS = 'ios'
    }
  }
)

test('Android search measures mixed-script hints with native font metrics at large text sizes', async () => {
  platform.OS = 'android'
  platform.width = 1280
  platform.fontScale = 2
  try {
    const hint = 'ابحث عن Saffron Orbit'
    await render(
      <TypographyProvider
        language="ar"
        scale={1.56}
        roles={{ body: { size: 14, leading: 20 / 14 } }}
      >
        <DrawnSearchField
          value=""
          label="بحث"
          placeholder={hint}
          onChangeText={vi.fn()}
        />
      </TypographyProvider>
    )
    const editor = tree.root.findByType('input')
    expect(editor.props.placeholder).toBe(hint)
    expect(editor.props.allowFontScaling).toBe(true)
    const style = Object.assign({}, ...editor.props.style)
    expect(style.fontSize).toBeCloseTo(21.84)
    expect(style.lineHeight).toBeUndefined()
    expect(style.includeFontPadding).toBe(true)
    expect(style.textAlignVertical).toBe('center')
    expect(style.paddingVertical).toBe(0)
    expect(style.minHeight).toBeGreaterThanOrEqual(62.4)
  } finally {
    platform.OS = 'ios'
    platform.width = 393
  }
})

test('Android large text keeps a named search command and the full prompt for the reader', async () => {
  platform.OS = 'android'
  platform.fontScale = 2
  try {
    await render(
      <DrawnSearchField
        value=""
        label="بحث"
        placeholder="ابحث عن مطعم قريب"
        onChangeText={vi.fn()}
        accessory={{ id: 'ask', label: 'اسأل', icon: <i />, onPress: vi.fn() }}
      />
    )
    expect(tree.root.findByType('input').props).toMatchObject({
      placeholder: 'بحث',
      accessibilityHint: 'ابحث عن مطعم قريب',
    })
    const ask = tree.root.findByType('button')
    expect(ask.props.accessibilityLabel).toBe('اسأل')
    expect(ask.findAllByType('span')).toHaveLength(0)
    expect(ask.findAllByType('i')).toHaveLength(1)
  } finally {
    platform.OS = 'ios'
  }
})

test('Android section search confines its pressed state to the inset accessory', async () => {
  platform.OS = 'android'
  try {
    await render(
      <DrawnSearchField
        placement="stacked"
        label="Search"
        value=""
        onChangeText={vi.fn()}
        accessory={{ id: 'ask', label: 'Ask', icon: <i />, onPress: vi.fn() }}
      />
    )
    const command = tree.root.findByType('button')
    const plate = () => Object.assign({}, ...command.findByType('i').parent!.props.style)
    const idle = plate()
    expect(command.props.android_ripple).toBeUndefined()
    await act(async () => command.props.onPressIn())
    expect(plate()).toMatchObject({
      borderRadius: idle.borderRadius,
      minHeight: idle.minHeight,
      backgroundColor: normalizeColor('black', 0.22),
    })
    await act(async () => command.props.onPressOut())
    expect(plate()).toEqual(idle)
  } finally {
    platform.OS = 'ios'
  }
})

test('compact Android header values keep their 48 dp action outside the smaller state layer', async () => {
  platform.OS = 'android'
  const onPress = vi.fn()
  try {
    await render(
      <DrawnNavigationBar
        title="Area"
        trailing={[
          {
            id: 'credits',
            label: 'Credits',
            value: '405',
            compactValue: true,
            icon: <i />,
            onPress,
          },
        ]}
      />
    )
    const button = tree.root.findByType('button')
    expect(
      Object.assign({}, ...button.props.style({ pressed: false }).flat(2))
    ).toMatchObject({ minHeight: 48, borderWidth: 2 })
    const face = () => Object.assign({}, ...button.findByType('i').parent!.props.style)
    expect(face()).toMatchObject({ minHeight: 40, backgroundColor: '#eee' })
    await act(async () => button.props.onPressIn())
    expect(face().backgroundColor).toBe('#ddd')
    await act(async () => button.props.onPressOut())
    expect(face().backgroundColor).toBe('#eee')
    button.props.onPress({})
    expect(onPress).toHaveBeenCalledOnce()
  } finally {
    platform.OS = 'ios'
  }
})

test('Android preserves the scroll viewport as the header divider appears', async () => {
  platform.OS = 'android'
  try {
    const edge = () =>
      Object.assign({}, ...tree.root.findByType('safe-view' as never).props.style)
    await render(<DrawnNavigationBar title="Harbour" backgroundColor="#421256" />)
    expect(edge()).toMatchObject({ borderBottomWidth: 0.5, borderColor: 'transparent' })
    await act(async () => tree.update(<DrawnNavigationBar title="Harbour" />))
    expect(edge().borderBottomWidth).toBe(0.5)
    expect(edge().borderColor).not.toBe('transparent')
  } finally {
    platform.OS = 'ios'
  }
})

test('Android keeps the editor and its changing action in one native keyboard row', async () => {
  platform.OS = 'android'
  try {
    await render(
      <>
        <DrawnNavigationBar title="Search" back={back} />
        <DrawnSearchField
          placement="stacked"
          label="Search"
          value="Saffron"
          onChangeText={vi.fn()}
          dismissLabel="Close"
          accessory={{ id: 'ask', label: 'Ask', onPress: vi.fn() }}
        />
        <button type="button">First result</button>
      </>
    )
    const editor = tree.root.findByType('input')
    const row = editor.parent!.parent!
    const check = (label: string) => {
      // Flattening these controls into the page lets an overlapping full-width
      // layer sort the results before the inset editor in Android's focus search.
      expect(row.props.collapsable).toBe(false)
      expect(row.props.accessible).not.toBe(true)
      expect(row.findByType('input')).toBe(editor)
      expect(row.findAllByType('button').map((n) => n.props.accessibilityLabel)).toEqual([
        label,
      ])
    }
    check('Ask')
    await act(async () => editor.props.onFocus())
    check('Close')
    const close = row.findByType('button')
    await act(async () => {
      editor.props.onBlur()
      close.props.onFocus()
    })
    await act(async () => close.props.onPress({}))
    check('Ask')
    await act(async () => editor.props.onFocus())
    await act(async () => editor.props.onBlur())
    await act(async () => editor.props.onFocus())
    check('Close')
    expect(editor.props.value).toBe('Saffron')
  } finally {
    platform.OS = 'ios'
  }
})

test('the enlarged Android inline location fits its disclosure and one line of text between full touch targets', async () => {
  const density = 2.625
  platform.OS = 'android'
  platform.width = 1080 / density
  platform.fontScale = 1.3
  try {
    await render(
      <TypographyProvider language="ar" scale={3.12 / platform.fontScale}>
        <DrawnNavigationBar
          title="أفلام"
          titleRole="eyebrow"
          subtitle="Lantern Quarter"
          titleMenu={{ ...menu, disclosureLine: 'subtitle' }}
          leading={[
            { id: 'categories', label: 'Categories', icon: <i />, onPress: vi.fn() },
          ]}
          trailing={[
            {
              id: 'profile',
              label: 'Profile',
              portrait: { initials: 'MA', size: 42 },
              onPress: vi.fn(),
            },
          ]}
        />
      </TypographyProvider>
    )
    const bar = tree.root.findByType('safe-view' as never).findAllByType('div')[0]
    const layout = Object.assign({}, ...bar.props.style)
    const [leading, area, portrait] = bar.findAllByType('button')
    expect(area.props.testID).toBe(menu.id)
    const [left, control, right] = [leading, area, portrait].map((node) =>
      Object.assign({}, ...node.props.style({ pressed: false }).flat(2))
    )
    const arrow = area.findByType('svg')
    const gap = arrow.parent!.parent!.props.style.gap
    // The original 1080 px Android capture measured this untranslated
    // location at 691 px with Arabic AX5 and system text at 1.3.
    const required =
      691 / density +
      gap +
      arrow.props.width +
      2 * (control.paddingHorizontal + control.borderWidth)
    const available =
      platform.width -
      layout.paddingLeft -
      layout.paddingRight -
      2 * layout.gap -
      left.width -
      right.width
    expect([left.width, right.width]).toEqual([48, 48])
    expect(arrow.props.width).toBeCloseTo(12 * 3.12 * 0.78)
    expect(required).toBeLessThanOrEqual(available)
  } finally {
    platform.width = 393
    platform.OS = 'ios'
  }
})

test.each([
  { width: 411, size: 42, inline: true },
  { width: 320, size: 42, inline: false },
  { width: 411, size: 80, inline: false },
])(
  'Android fits an enlarged area selector between two icon actions at $width dp with a $size dp portrait',
  async ({ width, size, inline }) => {
    platform.OS = 'android'
    platform.width = width
    platform.fontScale = 1.3
    try {
      await render(
        <TypographyProvider scale={3.12 / platform.fontScale}>
          <DrawnNavigationBar
            title="أفلام"
            titleRole="eyebrow"
            subtitle="Lantern Quarter"
            titleMenu={{ ...menu, disclosureLine: 'subtitle' }}
            leading={[
              { id: 'categories', label: 'Categories', icon: <i />, onPress: vi.fn() },
            ]}
            trailing={[
              {
                id: 'profile',
                label: 'Profile',
                portrait: { initials: 'MA', size },
                onPress: vi.fn(),
              },
            ]}
          />
        </TypographyProvider>
      )
      const bar = tree.root.findByType('safe-view' as never).findAllByType('div')[0]
      expect(bar.findAllByType('button').map((node) => node.props.testID)).toEqual(
        inline ? ['categories', menu.id, 'profile'] : [menu.id, 'categories', 'profile']
      )
      const title = bar
        .findAllByType('div')
        .find((node) =>
          [node.props.style].flat().some((style) => style?.flexBasis === '100%')
        )
      expect(!!title).toBe(!inline)
      if (inline)
        expect(Object.assign({}, ...bar.props.style)).toMatchObject({
          paddingLeft: 4,
          paddingRight: 4,
          gap: 2,
        })
    } finally {
      platform.width = 393
      platform.OS = 'ios'
    }
  }
)

function isSearchFieldGroup({ type, props }: ReactElement) {
  return (
    type === 'div' &&
    typeof props === 'object' &&
    props !== null &&
    'collapsable' in props &&
    props.collapsable === false
  )
}

test('Android search hides the IME only on confirmed departure from the whole field', async () => {
  platform.OS = 'android'
  vi.useFakeTimers()
  hideSearchKeyboard.mockClear()
  try {
    const group = {}
    await act(async () => {
      tree = TestRenderer.create(
        <DrawnSearchField
          label="Search"
          value="Saffron"
          onChangeText={vi.fn()}
          dismissLabel="Close"
        />,
        {
          createNodeMock: (node) => (isSearchFieldGroup(node) ? group : null),
        }
      )
    })
    const editor = tree.root.findByType('input')
    await act(async () => editor.props.onFocus())
    const close = tree.root.findByType('button')
    await act(async () => {
      editor.props.onBlur()
      close.props.onFocus()
      vi.advanceTimersByTime(32)
      close.props.onBlur()
      editor.props.onFocus()
      vi.advanceTimersByTime(32)
    })
    expect(hideSearchKeyboard).not.toHaveBeenCalled()
    await act(async () => editor.props.onBlur())
    expect(hideSearchKeyboard).not.toHaveBeenCalled()
    await act(async () => {
      vi.advanceTimersByTime(32)
    })
    expect(hideSearchKeyboard).toHaveBeenCalledExactlyOnceWith(group)
    await act(async () => editor.props.onFocus())
    expect(tree.root.findByType('button').props.accessibilityLabel).toBe('Close')
    expect(editor.props.value).toBe('Saffron')
  } finally {
    vi.useRealTimers()
    platform.OS = 'ios'
  }
})

test('Android Close keeps keyboard navigation in the search row without another blur', async () => {
  platform.OS = 'android'
  vi.useFakeTimers()
  const row = {}
  const field = { focus: vi.fn(), blur: vi.fn() }
  const changed = vi.fn()
  hideSearchKeyboard.mockClear()
  hideSearchKeyboard.mockReturnValueOnce(true)
  try {
    await act(async () => {
      tree = TestRenderer.create(
        <DrawnSearchField
          value="Saffron"
          label="Search"
          dismissLabel="Close"
          onChangeText={vi.fn()}
          onFocusChange={changed}
          accessory={{ id: 'ask', label: 'Ask', onPress: vi.fn() }}
        />,
        {
          createNodeMock: (node) =>
            node.type === 'input' ? field : isSearchFieldGroup(node) ? row : null,
        }
      )
    })
    const editor = tree.root.findByType('input')
    await act(async () => editor.props.onFocus())
    const close = tree.root.findByType('button')
    await act(async () => {
      editor.props.onBlur()
      close.props.onFocus()
    })
    await act(async () => close.props.onPress({}))
    expect(field.focus).toHaveBeenCalledOnce()
    expect(field.blur).not.toHaveBeenCalled()
    expect(hideSearchKeyboard).toHaveBeenCalledExactlyOnceWith(row, true)
    await act(async () => {
      editor.props.onFocus()
      vi.advanceTimersByTime(32)
    })
    expect(tree.root.findByType('button').props.testID).toBe('ask')
    expect(changed.mock.calls).toEqual([[true], [false]])
    await act(async () => {
      editor.props.onBlur()
      vi.advanceTimersByTime(32)
      editor.props.onFocus()
    })
    expect(tree.root.findByType('button').props.accessibilityLabel).toBe('Close')
    expect(changed.mock.calls).toEqual([[true], [false], [true]])
    expect(editor.props.value).toBe('Saffron')
  } finally {
    hideSearchKeyboard.mockReset()
    vi.useRealTimers()
    platform.OS = 'ios'
  }
})

test('Android fits a measured one-line translation beside Back and keeps long headings stacked', async () => {
  platform.OS = 'android'
  platform.width = 411
  platform.fontScale = 1.3
  try {
    await render(
      <NavigationDirection.Provider value="rtl">
        <SafeAreaInsetsContext.Provider
          value={{ top: 24, right: 0, bottom: 48, left: 0 }}
        >
          <TypographyProvider scale={2.4}>
            <DrawnNavigationBar title="بحث" back={back} />
          </TypographyProvider>
        </SafeAreaInsetsContext.Provider>
      </NavigationDirection.Provider>
    )
    const bar = tree.root.findByType('safe-view' as never).findAllByType('div')[0]
    const direction = () => Object.assign({}, ...bar.props.style).flexDirection
    const measure = async (...sizes: number[]) => {
      const heading = bar.findByType('span')
      await act(async () =>
        heading.props.onTextLayout({
          nativeEvent: { lines: sizes.map((width) => ({ width })) },
        })
      )
    }
    expect(direction()).toBe('column')
    await measure(280, 53)
    expect(direction()).toBe('column')
    await measure(328)
    expect(direction()).toBe('column')
    await measure(93)
    expect(direction()).toBe('row')
    expect(bar.findByType('button').props.accessibilityLabel).toBe(back.label)
    await act(async () => bar.props.onLayout({ nativeEvent: { layout: { width: 176 } } }))
    expect(direction()).toBe('column')
    await act(async () => bar.props.onLayout({ nativeEvent: { layout: { width: 177 } } }))
    expect(direction()).toBe('row')
  } finally {
    platform.OS = 'ios'
    platform.width = 393
  }
})

test('Android search fits its shaped example to the editor independently of the command', async () => {
  platform.OS = 'android'
  platform.width = 411
  platform.fontScale = 1.3
  try {
    const example = 'Search for Saffron Orbit'
    await render(
      <TypographyProvider roles={{ body: { size: 14 } }}>
        <DrawnSearchField
          label="Search"
          value=""
          placeholder={example}
          onChangeText={vi.fn()}
          accessory={{ id: 'ask', label: 'Ask Outing', icon: <i />, onPress: vi.fn() }}
        />
      </TypographyProvider>
    )
    const editor = tree.root.findByType('input')
    const resize = (width: number) =>
      act(async () => editor.props.onLayout({ nativeEvent: { layout: { width } } }))
    const hint = tree.root.findAllByType('span').find((s) => s.props.onTextLayout)!
    expect(hint.props).toMatchObject({
      'aria-hidden': true,
      accessible: false,
      pointerEvents: 'none',
    })
    await act(async () =>
      hint.props.onTextLayout({
        nativeEvent: { lines: [{ width: 116.1 }, { width: 92.4 }] },
      })
    )
    await resize(191.6)
    expect(editor.props).toMatchObject({
      placeholder: 'Search',
      accessibilityHint: example,
    })
    expect(tree.root.findByType('button').findByType('span').children).toEqual([
      'Ask Outing',
    ])
    await resize(209)
    expect(editor.props.placeholder).toBe(example)
    expect(editor.props.accessibilityHint).toBeUndefined()
    expect(tree.root.findByType('input')).toBe(editor)
  } finally {
    platform.OS = 'ios'
    platform.width = 393
  }
})

test('Android uses the returned RTL pane for a plain Back bar when the window still reports landscape', async () => {
  platform.OS = 'android'
  platform.width = 914
  platform.fontScale = 1.3
  try {
    await render(
      <NavigationDirection.Provider value="rtl">
        <SafeAreaInsetsContext.Provider
          value={{ top: 24, right: 0, bottom: 48, left: 0 }}
        >
          <TypographyProvider scale={3.12 / platform.fontScale}>
            <DrawnNavigationBar title="معرض المكوّنات" back={back} />
          </TypographyProvider>
        </SafeAreaInsetsContext.Provider>
      </NavigationDirection.Provider>
    )
    const bar = tree.root.findByType('safe-view' as never).findAllByType('div')[0]
    expect(Object.assign({}, ...bar.props.style).direction).toBe('rtl')
    const props = () => Object.assign({}, ...bar.props.style)
    expect(props().flexDirection).toBe('row')
    await act(async () => bar.props.onLayout({ nativeEvent: { layout: { width: 411 } } }))
    expect(props()).toMatchObject({
      direction: 'rtl',
      flexDirection: 'column',
      alignItems: 'flex-start',
      flexWrap: 'nowrap',
    })
    const heading = bar.findAll((node) => node.props.accessibilityRole === 'header')[0]
    expect(Object.assign({}, ...heading.props.style)).toMatchObject({
      alignSelf: 'stretch',
      flexGrow: 0,
    })
    await act(async () => bar.props.onLayout({ nativeEvent: { layout: { width: 640 } } }))
    expect(props().flexDirection).toBe('row')
  } finally {
    platform.OS = 'ios'
    platform.width = 393
    platform.fontScale = 1
  }
})

test.each([
  [1280, 1, 1, 0, 20, true],
  [1280, 2, 1, 0, 40, true],
  [1280, 2, 1.56, 0, 62.4, true],
  [1280, 2, 1, 1.25, 25, true],
  [393, 2, 1.56, 0, 20, false],
] as const)(
  'Android search sizes command artwork with its label at width %i, scale %f × %f and limit %f',
  async (width, fontScale, scale, limit, expected, labelled) => {
    platform.OS = 'android'
    platform.width = width
    platform.fontScale = fontScale
    try {
      const icon = (size: number) => <i data-size={size} />
      await render(
        <TypographyProvider
          scale={scale}
          roles={{ footnote: { maxFontSizeMultiplier: limit } }}
        >
          <DrawnSearchField
            placement="stacked"
            label="Search"
            value=""
            onChangeText={vi.fn()}
            accessory={{ id: 'ask', label: 'Ask', icon, onPress: vi.fn() }}
          />
        </TypographyProvider>
      )
      const command = tree.root.findByType('button')
      expect(command.props.accessibilityLabel).toBe('Ask')
      expect(command.findByType('i').props['data-size']).toBeCloseTo(expected)
      expect(command.findAllByType('span')).toHaveLength(labelled ? 1 : 0)
    } finally {
      platform.OS = 'ios'
      platform.width = 393
      platform.fontScale = 1
    }
  }
)

test.each([true, false])(
  'a full action at the departing edge clears the remaining strip, forward=%s',
  (forward) => {
    const host = { getBoundingClientRect: () => ({ top: 100, height: 500 }) }
    function measure(remaining: number, height: number) {
      const top = 100 + (forward ? remaining - height : 500 - remaining)
      const view = { getBoundingClientRect: vi.fn(() => ({ top, height })) }
      const groups: ScrollGroups = new Set([
        { view, minimumVisibleHeight: 'full', clearance: 8 },
      ])
      const delta = scrollGroupAdjustment(host, groups, forward, 400)
      expect(view.getBoundingClientRect).toHaveBeenCalledOnce()
      return delta
    }
    for (const height of [48, 135]) {
      expect(measure(16, height)).toBe(forward ? 16 : -16)
      expect(measure(height, height)).toBe(0)
      expect(measure(0, height)).toBe(0)
    }
    expect(measure(16, 515)).toBe(0)
  }
)

test.each([true, false])(
  'Android projects an exit across the opposite edge in one correction, forward=%s',
  (forward) => {
    const pane = { top: 297, height: 1033 }
    const host = { getBoundingClientRect: () => pane }
    function group(top: number, height: number, minimum: number | 'full') {
      const start = forward ? top : pane.height - top - height
      const measure = vi.fn(() => ({ top: pane.top + start, height }))
      return {
        view: { getBoundingClientRect: measure },
        minimumVisibleHeight: minimum,
        clearance: 0,
      }
    }
    // Clearing a 38 px strip introduces 28 px of a 96 px action. Finishing
    // the action then leaves a second strip at the departing edge.
    const open = group(38 - 292, 292, 96)
    const heading = group(pane.height + 10, 96, 'full')
    const next = group(50, 96, 'full')
    for (const groups of [
      new Set([open, heading, next]),
      new Set([next, heading, open]),
    ]) {
      expect(scrollGroupAdjustment(host, groups, forward, 480)).toBe(forward ? 146 : -146)
    }
    for (const { view } of [open, heading, next]) {
      expect(view.getBoundingClientRect).toHaveBeenCalledTimes(2)
    }
  }
)

test.each([
  { name: 'phone link', top: 474, end: 1857, start: 1815, height: 126, minimum: 'full' },
  { name: 'tablet poster', top: 297, end: 1330, start: 1284, height: 560, minimum: 210 },
  {
    name: 'tablet category',
    top: 297,
    end: 1330,
    start: 1326,
    height: 96,
    minimum: 'full',
  },
] as const)(
  'Android clears the measured $name after a reverse fling',
  ({ top, end, start, height, minimum }) => {
    const host = { getBoundingClientRect: () => ({ top, height: end - top }) }
    const view = { getBoundingClientRect: () => ({ top: start, height }) }
    const groups: ScrollGroups = new Set([
      { view, minimumVisibleHeight: minimum, clearance: 0 },
    ])
    expect(scrollGroupAdjustment(host, groups, false, 480)).toBe(start - end)
  }
)

test('Android clears a departing directory link and completes the entering Save controls in one stop', () => {
  const host = { getBoundingClientRect: () => ({ top: 474, height: 1383 }) }
  function action(top: number) {
    return {
      view: { getBoundingClientRect: () => ({ top, height: 126 }) },
      minimumVisibleHeight: 'full' as const,
      clearance: 0,
    }
  }
  const groups = new Set([action(1856), action(449), action(452)])
  const correction = scrollGroupAdjustment(host, groups, false, 480)
  expect(correction).toBe(-25)
  for (const { view } of groups) {
    const { top, height } = view.getBoundingClientRect()
    const y = top - correction
    expect(y >= 1857 || (y >= 474 && y + height <= 1857)).toBe(true)
  }
})

test('Android settles inside one viewport and ignores a horizontally recycled title', () => {
  const host = {
    getBoundingClientRect: () => ({ left: 232, width: 1048, top: 80, height: 500 }),
  }
  const group = (top: number, height: number, left = 232) => ({
    view: { getBoundingClientRect: () => ({ top: 80 + top, height, left, width: 208 }) },
    minimumVisibleHeight: 'full' as const,
    clearance: 0,
  })
  const title = group(-110, 313, 1281)
  const entering = group(580, 90)
  const groups = new Set([title, entering])
  expect(scrollGroupAdjustment(host, groups, true, 500)).toBe(0)
  groups.add(group(-50, 150))
  expect(scrollGroupAdjustment(host, groups, true, 500)).toBe(170)
  groups.add(group(660, 430))
  // A chain of protected rows must never skip a full pane of content.
  expect(scrollGroupAdjustment(host, groups, true, 500)).toBeLessThanOrEqual(500)
})

test('Android resolves a five-pixel returning action and the opposite card preview in one stop', () => {
  const host = { getBoundingClientRect: () => ({ top: 474, height: 1383 }) }
  const groups: ScrollGroups = new Set()
  function row(top: number, height: number, minimum: number | 'full', clearance = 0) {
    const view = { getBoundingClientRect: vi.fn(() => ({ top, height })) }
    groups.add({ view, minimumVisibleHeight: minimum, clearance })
  }
  // The tap row opposite the entering coupon has two actions, each 48 dp.
  // Completing the coupon alone would leave a fragment of the second action.
  row(287, 192, 'full')
  row(1523, 515, 252)
  row(75, 168, 'full', 21)
  row(1365, 126, 'full')
  row(-62, 126, 'full')
  row(1197, 126, 'full')
  row(-212, 118, 'full')
  const correction = scrollGroupAdjustment(host, groups, false, 1030)
  expect(correction).toBe(-686)
  for (const { view } of groups) {
    expect(view.getBoundingClientRect).toHaveBeenCalledOnce()
    const { top, height } = view.getBoundingClientRect!()
    const y = top - correction
    expect(y >= 1857 || (y >= 474 && y + height <= 1857)).toBe(true)
  }
})

test.each([
  { name: 'finish a caption and its pager', map: 706, expected: 240 },
  { name: 'keep the visible action while clearing a heading', map: 374, expected: -81 },
  { name: 'restore a clipped action', map: 173, expected: -154 },
])('Android reader expansion can $name', ({ map, expected }) => {
  const host = { getBoundingClientRect: () => ({ top: 327, height: 1724 }) }
  const groups: ScrollGroups = new Set()
  function row(top: number, height: number, preserveOnExpand = false) {
    const measure = vi.fn(() => ({ top, height }))
    groups.add({
      view: { getBoundingClientRect: measure },
      minimumVisibleHeight: 'full',
      preserveOnExpand,
      clearance: 0,
    })
  }
  row(map, 186, true)
  if (map === 706) {
    // A reader returned to the reminder with the service row flush
    // against the header. Removing the reminder exposed half a caption.
    row(326, 225)
    row(1987, 146)
    row(2164, 127)
    row(2302, 185)
  } else if (map === 374) {
    row(1676, 125)
    row(1832, 127)
    row(1970, 185)
  }
  expect(scrollGroupAdjustment(host, groups, 'expand', 1504)).toBe(expected)
  for (const { view } of groups) expect(view.getBoundingClientRect).toHaveBeenCalledOnce()
  expect(map - expected).toBeGreaterThanOrEqual(327)
  expect(map + 186 - expected).toBeLessThanOrEqual(2051)
})

test('Material headers reserve only the status area overlapping their current window', async () => {
  vi.resetModules()
  Object.assign(platform, { OS: 'android', Version: '31' })
  const area =
    await import('../../../packages/ui/src/components/navigation/navigation-stack/navigation-safe-area')
  const { MaterialHeader } =
    await import('../../../packages/ui/src/components/navigation/navigation-tabs/material-navigation')
  const windowInsets = { top: 36, bottom: 24, left: 0, right: 0 }
  let overlap = 0
  const provider = vi
    .mocked(area.SafeAreaProvider)
    .mockImplementation(({ children }) => (
      <area.SafeAreaInsetsContext.Provider value={{ ...windowInsets, top: overlap }}>
        {children}
      </area.SafeAreaInsetsContext.Provider>
    ))
  const header = (minimum = 0) => (
    <area.SafeAreaInsetsContext.Provider value={windowInsets}>
      <MaterialHeader title="Library" minimumTopInset={minimum} />
    </area.SafeAreaInsetsContext.Provider>
  )
  const padding = () => tree.root.findByType('div').props.style.paddingTop
  try {
    await act(async () => {
      tree = TestRenderer.create(header())
    })
    expect(padding()).toBe(0)
    overlap = 12
    await act(async () => tree.update(header()))
    expect(padding()).toBe(12)
    await act(async () => tree.update(header(16)))
    expect(padding()).toBe(16)
    overlap = windowInsets.top
    await act(async () => tree.update(header()))
    expect(padding()).toBe(36)
  } finally {
    provider.mockReset()
    Object.assign(platform, { OS: 'ios', Version: '26.2' })
  }
})

test('Android navigation mounts no layout, custom items or accessories without its native views', async () => {
  vi.resetModules()
  Object.assign(platform, { OS: 'android', Version: '31' })
  const native = await import('../../../packages/ui/src/styling/ports/native-controls')
  const host = vi.spyOn(native, 'controlHost').mockReturnValue(null)
  const Child = vi.fn(() => <div />)
  const item = { id: 'save', control: <Child /> }
  try {
    const { MaterialHeader, MaterialToolbar, MaterialSearchField, MaterialTabs } =
      await import('../../../packages/ui/src/components/navigation/navigation-tabs/material-navigation')
    const { NavigationScrollContent } =
      await import('../../../packages/ui/src/components/navigation/navigation-tabs/tabs.native')
    await act(async () => {
      tree = TestRenderer.create(
        <>
          <MaterialHeader title="Trips" trailing={[item]} />
          <MaterialHeader title="Trips" largeTitle />
          <MaterialToolbar groups={[[item]]} />
          <MaterialSearchField label="Search" value="" onChangeText={vi.fn()} />
          <MaterialTabs
            items={[]}
            selected={() => false}
            bottomInset={4}
            select={vi.fn()}
            accessory={<Child />}
          />
          <NavigationScrollContent>
            <Child />
          </NavigationScrollContent>
        </>
      )
    })
    expect(host.mock.calls.map(([name]) => name)).toEqual([
      'NavigationBar',
      'NavigationLargeTitle',
      'NavigationToolbar',
      'NavigationSearchField',
      'NavigationTabs',
      'ScrollFocusRegion',
    ])
    expect(tree.toJSON()).toBeNull()
    expect(Child).not.toHaveBeenCalled()
  } finally {
    host.mockRestore()
    Object.assign(platform, { OS: 'ios', Version: '26.2' })
  }
})

test.each(['transition', 'debounce'])(
  'Android search waits for the owner to commit a %s before acknowledging an edit',
  async (mode) => {
    vi.resetModules()
    Object.assign(platform, { OS: 'android', Version: '31' })
    if (mode === 'debounce') vi.useFakeTimers()
    try {
      const { NavigationSearchField } =
        await import('../../../packages/ui/src/components/navigation/navigation-bar/stack.native')
      const commits: { value: string; eventCount: number }[] = []
      let timer: ReturnType<typeof setTimeout>
      function recordConfiguration() {
        const { value, eventCount } = tree.root.findByType('section').props.configuration
        commits.push({ value, eventCount })
      }
      async function typeQuery(text: string, eventCount: number) {
        await act(async () => {
          tree.root
            .findByType('section')
            .props.onQuery({ nativeEvent: { text, eventCount } })
        })
      }
      function Owner() {
        const [value, setValue] = useState('maps')
        return (
          <NavigationSearchField
            label="Search"
            value={value}
            onChangeText={(text) => {
              if (mode === 'transition') {
                startTransition(() => setValue(text))
              } else {
                clearTimeout(timer)
                timer = setTimeout(() => setValue(text), 100)
              }
            }}
          />
        )
      }
      await render(
        <Profiler id="search" onRender={recordConfiguration}>
          <Owner />
        </Profiler>
      )
      const initial = { value: 'maps', eventCount: 0 }
      expect(commits).toEqual([initial])
      await typeQuery('maples', 1)
      if (mode === 'debounce') {
        expect(commits).toEqual([initial])
        await act(async () => {
          vi.advanceTimersByTime(100)
        })
      }
      expect(commits).toEqual([initial, { value: 'maples', eventCount: 1 }])
      if (mode === 'debounce') {
        await typeQuery('maples a', 2)
        vi.advanceTimersByTime(50)
        await typeQuery('maples ab', 3)
        await act(async () => {
          vi.advanceTimersByTime(100)
        })
        expect(commits.slice(2)).toEqual([{ value: 'maples ab', eventCount: 3 }])
      }
    } finally {
      if (mode === 'debounce') vi.useRealTimers()
      Object.assign(platform, { OS: 'ios', Version: '26.2' })
    }
  }
)

test('Android search focus changes cannot acknowledge an edit for the owner', async () => {
  vi.resetModules()
  Object.assign(platform, { OS: 'android', Version: '31' })
  try {
    const { MaterialSearchScope, MaterialSearchField } =
      await import('../../../packages/ui/src/components/navigation/navigation-tabs/material-navigation')
    const onChangeText = vi.fn()
    await render(
      <MaterialSearchScope>
        <MaterialSearchField label="Search" value="maps" onChangeText={onChangeText} />
      </MaterialSearchScope>
    )
    const field = tree.root.findByType('section')
    await act(async () => {
      field.props.onQuery({ nativeEvent: { text: 'maples', eventCount: 1 } })
      field.props.onFocusChange({ nativeEvent: { focused: true } })
    })
    expect(onChangeText).toHaveBeenCalledWith('maples')
    expect(field.props.style.position).toBe('absolute')
    expect(field.props.configuration).toMatchObject({ value: 'maps', eventCount: 0 })
  } finally {
    Object.assign(platform, { OS: 'ios', Version: '26.2' })
  }
})

test('Android native navigation routes toolbar commands and search changes through Material controls', async () => {
  vi.resetModules()
  Object.assign(platform, { OS: 'android', Version: '31' })
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const expo = new Module(path)
  expo.exports = {
    requireNativeViewManager: (module: string, name: string) =>
      module === 'ThestralMaterialControls' && name === 'MaterialNavigationView'
        ? 'section'
        : undefined,
  }
  require.cache[path] = expo
  vi.stubGlobal('expo', { modules: { ThestralMaterialControls: {} } })
  const save = vi.fn()
  const query = vi.fn()
  const scan = vi.fn()
  try {
    const stack =
      await import('../../../packages/ui/src/components/navigation/navigation-bar/stack.native')
    function RejectingSearchOwner() {
      const [, rejectEdit] = useReducer((revision: number) => revision + 1, 0)
      return (
        <stack.NavigationSearchField
          autoFocus
          label="Search"
          value=""
          onChangeText={(text) => {
            query(text)
            rejectEdit()
          }}
          dismissLabel="Dismiss search"
          dismissTestID="close-search"
          accessory={{ id: 'scan', label: 'Scan', systemImage: 'plus', onPress: scan }}
        />
      )
    }
    expect(stack.usesSystemNavigationBar).toBe(true)
    await act(async () => {
      tree = TestRenderer.create(
        <>
          <stack.NavigationBar title="Library" largeTitle back={back} trailing={[menu]} />
          <stack.NavigationToolbar groups={[[{ ...action, onPress: save }]]} />
          <RejectingSearchOwner />
          <stack.NavigationHeaderCircle
            diameter={54}
            action={action}
            pointSize={24}
            tint="#000"
            foregroundColor="#fff"
          />
        </>
      )
    })
    const views = tree.root.findAllByType('section').map((node) => node.props)
    expect(views.map((node) => node.configuration.kind)).toEqual([
      'large',
      'toolbar',
      'search',
      'circle',
    ])
    expect(views[0].configuration).toMatchObject({
      title: 'Library',
      back: { id: 'back' },
      items: [{ id: 'options', actions: [{ id: 'save', systemImage: 'bookmark.fill' }] }],
    })
    expect(views[2].configuration).toMatchObject({
      autoFocus: true,
      eventCount: 0,
      dismissLabel: 'Dismiss search',
      dismissTestID: 'close-search',
      items: [{ id: 'scan', label: 'Scan', systemImage: 'plus' }],
    })
    views[2].onAction({ nativeEvent: { id: 'expired' } })
    expect(scan).not.toHaveBeenCalled()
    views[2].onAction({ nativeEvent: { id: 'scan' } })
    expect(scan).toHaveBeenCalledOnce()
    expect(views[3].style).toEqual({ width: 54, height: 54 })
    views[1].onAction({ nativeEvent: { id: 'save' } })
    await act(async () => {
      views[2].onQuery({ nativeEvent: { text: 'ma', eventCount: 2 } })
      views[2].onQuery({ nativeEvent: { text: 'maps', eventCount: 4 } })
    })
    expect(save).toHaveBeenCalledOnce()
    expect(query).toHaveBeenCalledWith('maps')
    // Even a controlled owner that rejects the edits must acknowledge the latest one.
    expect(tree.root.findAllByType('section')[2].props.configuration).toMatchObject({
      value: '',
      eventCount: 4,
    })
    expect(tree.root.findAllByType('button')).toHaveLength(0)
  } finally {
    vi.unstubAllGlobals()
    Object.assign(platform, { OS: 'ios', Version: '26.2' })
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
  }
})
