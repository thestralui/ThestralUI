import { getTypography, TypographyProvider } from '@thestralui/web/typography'
import { act, createElement, type ReactElement } from 'react'
import { normalizeColor } from '@thestralui/web'
import TestRenderer from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import {
  NavigationBar,
  NavigationSearchField,
  NavigationStack,
  NavigationStackProvider,
  NavigationToolbar,
  useNavigationScrollToTop,
  type NavigationStackHosts,
} from '../src/stack.native'
import {
  DrawnNavigationBar,
  DrawnNavigationToolbar,
  DrawnSearchField,
} from '../src/stackFallback'
import { NavigationDirection } from '../src/navigationLayout'
import { NavigationItemButton, NavigationPortrait } from '../src/navigationTypography'
import { NavigationHeaderCircle } from '../src/NavigationHeaderCircle'
import { WebSearchField } from '../src/WebSearchField'

const platform = vi.hoisted(() => ({
  OS: 'ios',
  Version: '26.2',
  width: 393,
  fontScale: 1,
}))
const appearance = vi.hoisted(() => ({ dark: false }))
const screenFlags = vi.hoisted(() => ({
  experiment: {
    synchronousHeaderSubviewUpdatesEnabled: true,
    synchronousHeaderConfigUpdatesEnabled: true,
    synchronousScreenUpdatesEnabled: true,
  },
}))
vi.mock('react-native-screens', () => ({ featureFlags: screenFlags }))
vi.mock('react-native', () => ({ Platform: platform }))
vi.mock('@thestralui/glass', () => ({ Glass: 'material' }))
vi.mock('@thestralui/react-native-svg', () => ({ Svg: 'svg', Path: 'path' }))
vi.mock('../src/navigationSafeArea', () => ({
  SafeAreaView: 'safe-view',
  SafeAreaProvider: 'safe-provider',
}))
vi.mock('../src/navigationPrimitives', () => ({
  Platform: platform,
  I18nManager: { isRTL: false },
  useWindowDimensions: () => ({ width: platform.width, fontScale: platform.fontScale }),
  StyleSheet: { create: (styles: object) => styles },
  View: 'div',
  Text: 'span',
  TextInput: 'input',
  Pressable: 'button',
}))
vi.mock('../src/index', () => ({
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
}))

const element = (type: string) => (props: object) => createElement(type, props)
const hosts = {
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
} satisfies NavigationStackHosts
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
  expect(tree.root.findByType('h1').props.style.fontSize).toBe(
    getTypography('eyebrow', { platform: 'ios' }).size
  )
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

test('system search moves an enlarged body line into its own row and restores its placement', async () => {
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
  expect(input.props.placement).toBe('integrated')
  platform.fontScale = 3.12
  await act(async () => tree.update(field()))
  expect(input.props).toMatchObject({
    placement: 'stacked',
    allowToolbarIntegration: false,
  })
  platform.fontScale = 1
  await act(async () => tree.update(field()))
  expect(input.props).toMatchObject({
    placement: 'integrated',
    allowToolbarIntegration: true,
  })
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
  expect(tree.root.findByType(NavigationItemButton).props).toMatchObject({
    action: location,
    foregroundColor: '#fff',
  })
  expect(tree.root.findByType('aside').props.hidesSharedBackground).toBe(true)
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
    expect(tree.root.findByType(NavigationItemButton).props).toMatchObject({
      action: balance,
      dark: true,
      foregroundColor: 'white',
    })
    expect(tree.root.findByType('aside').props.hidesSharedBackground).toBe(true)
  } finally {
    appearance.dark = false
  }
})

test('a compound item can grow beyond its minimum as UIKit measures a larger value', async () => {
  vi.resetModules()
  const path = require.resolve('expo-modules-core')
  const previous = require.cache[path]
  const { Module } = require('node:module')
  const expo = new Module(path)
  expo.exports = { requireNativeViewManager: () => 'span' }
  require.cache[path] = expo
  vi.stubGlobal('expo', { modules: { ThestralNavigationTypography: {} } })
  try {
    const { NavigationItemButton: Item } = await import('../src/navigationTypography')
    const content = { title: '405', imageURI: 'file:///coin.png', imageSize: 23 }
    const item = (size: { width?: number; minWidth?: number }) => (
      <Item dark action={{ ...action, content: { ...content, ...size } }} />
    )
    await render(item({ minWidth: 63 }))
    const host = () => tree.root.findByType('span').props
    const measure = async (width: number) =>
      act(async () => host().onContentWidth({ nativeEvent: { width } }))
    expect(host().style.width).toBe(63)
    await measure(66)
    expect(host().style.width).toBe(66)
    await measure(59)
    expect(host().style.width).toBe(63)
    await act(async () => tree.update(item({ width: 63 })))
    await measure(80)
    expect(host().style.width).toBe(63)
  } finally {
    vi.unstubAllGlobals()
    if (previous) require.cache[path] = previous
    else delete require.cache[path]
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
  expect(tree.root.findByType(NavigationItemButton).props.action).toEqual(action)
  expect(tree.root.findByType('aside').props.hidesSharedBackground).toBe(true)
  tree.root.findByType(NavigationItemButton).props.action.onPress()
  expect(onPress).toHaveBeenCalledOnce()
})

test.each(['web', 'android'])(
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

test.each(['web', 'android'])(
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
  const button: TestRenderer.ReactTestInstance & {
    findByType(
      host: string | TestRenderer.ReactTestInstance['type']
    ): TestRenderer.ReactTestInstance
  } = tree.root.findByType('button')
  expect(button.props.accessibilityState).toMatchObject({
    selected: true,
    expanded: true,
  })
  expect(
    Object.assign({}, ...button.props.style({ pressed: false }).flat(2))
  ).toMatchObject({ width: 44, height: 44 })
  expect(button.findByType('material').props).toMatchObject({
    width: 40,
    height: 40,
    tint: '#362a3a',
    surface: 'white',
  })
  await act(async () => button.props.onPress({}))
  expect(onPress).toHaveBeenCalledOnce()
})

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
  expect(header.props.style.fontSize).toBeGreaterThan(pill.props.style.fontSize)
  expect(pill.props.style.fontSize).toBe(
    getTypography('footnote', { platform: 'ios' }).size
  )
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

test.each(['android', 'web'])(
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

test('the host stack preserves the system back gesture and honors reduced motion', async () => {
  await render(<NavigationStack screens={['home', 'detail']} reducedMotion />)
  expect(tree.root.findByType('main').props.screenOptions).toEqual({
    animation: 'none',
    gestureEnabled: true,
    headerBackButtonDisplayMode: 'minimal',
    headerShown: false,
  })
  expect(tree.root.findAllByType('article').map((item) => item.props.name)).toEqual([
    'home',
    'detail',
  ])
})

test('native large titles and trailing actions preserve the system scroll edge and back controls', async () => {
  await render(
    <NavigationBar title="Collection" largeTitle back={back} trailing={[action, menu]} />
  )
  expect(tree.root.findByType('nav').props).toMatchObject({
    displayMode: 'minimal',
    hidden: false,
  })
  // UIKit derives each history entry from the previous route's navigation title.
  expect(tree.root.findByType('nav').props.children).toBeUndefined()
  expect(tree.root.findByType('header').props.style).toEqual({ color: 'navy' })
  expect(tree.root.findByType('h1').props).toMatchObject({
    children: 'Collection',
    large: true,
    style: { color: 'black' },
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

test('the configured type roles reach stack titles, native toolbar items and the drawn search field', async () => {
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
    style: { fontFamily: 'Menlo', fontSize: 23, fontWeight: '600' },
    largeStyle: { fontFamily: 'Menlo', fontSize: 37, fontWeight: '800' },
  })
  for (const control of [
    ...tree.root.findAllByType('button'),
    tree.root.findByType('menu'),
  ]) {
    expect(control.props.style).toMatchObject({
      fontFamily: 'Georgia',
      fontSize: 14,
      fontWeight: '500',
    })
  }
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
  expect(button.props.icon).toBe('chevron.backward')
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
  expect(tree.root.findAllByType('button')).toHaveLength(2)
})

test('native toolbar groups map onto system items and flexible separating space', async () => {
  await render(<NavigationToolbar groups={[[action], [], [menu]]} />)
  expect(tree.root.findByType('section').props).toMatchObject({
    placement: 'bottom',
    tintColor: 'navy',
  })
  expect(tree.root.findAllByType('hr')).toHaveLength(1)
  expect(tree.root.findByType('hr').props.sharesBackground).toBe(false)
  expect(tree.root.findByType('menu').props.accessibilityLabel).toBe('Actions')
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
    const [system, drawn] = tree.root.findAllByType('button')
    expect(system.props).toMatchObject({
      accessibilityLabel: label,
      children: label,
      icon: 'house',
    })
    expect(drawn.props).toMatchObject({
      accessibilityLabel: label,
      accessibilityRole: 'button',
      testID: 'return-home',
    })
    await act(async () => {
      system.props.onPress()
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
    placement: 'integrated',
    allowToolbarIntegration: true,
    obscureBackground: false,
    hideWhenScrolling: false,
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

test.each([
  ['ios', '18.6'],
  ['android', '35'],
])('%s %s draws navigation controls without a native controller', async (OS, Version) => {
  vi.resetModules()
  Object.assign(platform, { OS, Version })
  try {
    const stack = await import('../src/stack.native')
    expect(stack.usesSystemNavigationBar).toBe(false)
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
          <stack.NavigationSearchField label="Search" value="" onChangeText={vi.fn()} />
        </>
      )
    })
    const scroll = tree.root.findByType('main').props
    expect(scroll.scrollToOverflowEnabled).toBe(false)
    scroll.onScroll(scrollEvent(-148))
    scroll.onClick()
    expect(ref.current.scrollTo).toHaveBeenCalledWith({ y: 0, animated: true })
    expect(tree.root.findByType('input').props.accessibilityRole).toBe('search')
    expect(tree.root.findAllByType('button').map((item) => item.props.testID)).toEqual([
      'back',
      'save',
    ])
  } finally {
    Object.assign(platform, { OS: 'ios', Version: '26.2', width: 393 })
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
      for (const os of ['android', 'web']) {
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
  await render(<NavigationBar title="" historyTitle="Riverside" back={back} />)
  expect(tree.root.findByType('article').props.options).toEqual({ title: 'Riverside' })
  expect(tree.root.findByType('h1').props.asChild).toBe(true)
  expect(tree.root.findByType('nav').props.children).toBeUndefined()
})

test('a mounted system stack defers header child updates until UIKit finishes its layout pass', async () => {
  await render(<NavigationStack screens={['detail']} />)
  expect(tree.root.findByType('main').props.activityEnabled).toBe(1)
  expect(screenFlags.experiment).toEqual({
    synchronousHeaderSubviewUpdatesEnabled: false,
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
  expect(tree.root.findByType('h1').props.asChild).toBe(true)
  const [heading, caption] = tree.root.findAllByType('span')
  expect(heading.children).toEqual([title])
  expect(caption.children).toEqual([subtitle])
  expect(heading.props.accessibilityRole).toBe('header')
  for (const label of [heading, caption]) {
    expect(label.props.allowFontScaling).toBe(true)
    expect(label.props.numberOfLines).toBeUndefined()
  }
  expect(tree.root.findByType('button').props.accessibilityLabel).toBe(action.label)
})

test('a media dismissal replaces the standard stack back item with its own native action', async () => {
  const dismiss = vi.fn()
  await render(
    <NavigationBar
      title="Film"
      back={{ ...back, systemImage: 'chevron.down', onPress: dismiss }}
    />
  )
  expect(tree.root.findByType('nav').props.hidden).toBe(true)
  const control = tree.root.findByType('button')
  expect(control.props.icon).toBe('chevron.down')
  control.props.onPress()
  expect(dismiss).toHaveBeenCalledOnce()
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
