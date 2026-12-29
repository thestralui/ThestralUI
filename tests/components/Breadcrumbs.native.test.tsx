import { fireEvent, render } from '@testing-library/react-native'
import { Breadcrumbs, type BreadcrumbsProps } from '@thestralui/private-ui/breadcrumbs'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, Theme, ThestralUIProvider } from 'thestralui/styling'
import { normalizeCSSColor, rgba } from '@thestralui/core/color/normalize'
import type { ReactTestInstance } from 'react-test-renderer'
import { beforeEach, expect, test, vi } from 'vitest'

const openURL = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))
vi.mock('react-native', async (original) => ({
  ...(await original<typeof import('react-native')>()),
  Linking: { openURL },
}))

beforeEach(() => {
  openURL.mockClear()
})

const base = getDefaultThestralUIConfig('native')
const config = createThestralUI({
  ...base,
  themes: {
    ...base.themes,
    light_brand: { ...base.themes.light, color: '#faf9fb', background: '#1c1b1e' },
    dark_brand: { ...base.themes.dark, color: '#1c1b1e', background: '#faf9fb' },
    dark_accent: { ...base.themes.dark, color: '#eec001' },
  },
})

function trail(
  props: BreadcrumbsProps,
  theme: 'light' | 'dark' | 'dark_accent' = 'light'
) {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Theme name={theme}>
        <Breadcrumbs {...props} />
      </Theme>
    </ThestralUIProvider>
  )
}

function textHost(root: ReactTestInstance, text: string) {
  return root.find(
    (node) => typeof node.type === 'string' && node.children.includes(text)
  )
}

function style(node: ReactTestInstance) {
  return Object.assign({}, ...[node.props.style].flat(Infinity))
}

test('keeps RTL links and the current page readable when a nested theme reverses the page colors', () => {
  const items = [{ label: 'المكتبة', href: '/library' }, { label: 'الطيور' }]
  for (const scheme of ['light', 'dark'] as const) {
    const app = render(
      <ThestralUIProvider config={config} defaultTheme={scheme}>
        <Theme name="brand">
          <Breadcrumbs testID="trail" dir="rtl" size="sm" items={items} />
        </Theme>
      </ThestralUIProvider>
    )
    const page = scheme === 'light' ? '#faf9fb' : '#1c1b1e'
    const surface = style(app.getByTestId('trail')).backgroundColor
    const fill = rgba(
      normalizeCSSColor(surface?.dynamic?.[scheme] ?? surface ?? 'transparent')!
    )
    const outer = rgba(normalizeCSSColor(page)!)
    function luminance(alpha: number) {
      const channel = (key: 'r' | 'g' | 'b') => {
        const value = (fill[key] * alpha + outer[key] * (1 - alpha)) / 255
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * channel('r') + 0.7152 * channel('g') + 0.0722 * channel('b')
    }
    for (const { label } of items) {
      const ink = style(textHost(app.UNSAFE_root, label)).color
      expect(ink?.dynamic?.[scheme] ?? ink).toBe(page)
    }
    const text = luminance(0) + 0.05
    const backing = luminance(fill.a) + 0.05
    expect(Math.max(text, backing) / Math.min(text, backing)).toBeGreaterThanOrEqual(4.5)
    app.unmount()
  }
})

test('exposes native link and current page state and hides RTL separators', () => {
  const onPress = vi.fn()
  const items = [
    { label: 'Home', href: '/home', onPress, accessibilityLabel: 'Workspace home' },
    { label: 'Settings' },
  ]
  const app = render(trail({ items, dir: 'rtl' }))
  const root = app.UNSAFE_root
  const link = textHost(root, 'Home')
  expect(style(link).minHeight).toBeGreaterThanOrEqual(44)
  expect(style(link).minWidth).toBeGreaterThanOrEqual(44)
  expect(style(link).paddingTop).toBeGreaterThan(0)
  expect(style(link).paddingBottom).toBe(style(link).paddingTop)
  expect(link.props.accessibilityRole).toBe('link')
  expect(link.props.accessibilityLabel).toBe('Workspace home')
  fireEvent.press(link)
  expect(onPress).toHaveBeenCalledOnce()
  const current = textHost(root, 'Settings')
  expect(current.props.accessibilityState).toMatchObject({ selected: true })
  expect(Number(style(current).fontWeight)).toBe(600)
  const separator = root.findAll(
    (node) => typeof node.type === 'string' && node.props.testID === 'symbol-left'
  )[0]
  expect(separator.props.accessibilityElementsHidden).toBe(true)
  expect(separator.props.importantForAccessibility).toBe('no-hide-descendants')
})

test('keeps the iOS overflow ellipsis inside its fixed RTL target at large text sizes', () => {
  const items = ['Library', 'Field guides', 'Birds', 'Wetlands'].map((label) => ({
    label,
    onPress: vi.fn(),
  }))
  const app = render(trail({ items, dir: 'rtl', maxItems: 3 }, 'dark'))
  const trigger = app.UNSAFE_root.findByType('GlassButtonView' as never)
  expect(trigger.props).toMatchObject({
    systemImage: 'ellipsis',
    systemImageSize: 17,
    style: { width: 44, height: 44 },
  })
})

test('opens the native overflow and activates a hidden destination once', () => {
  const onPress = vi.fn()
  const items = [
    { label: 'Home', href: '/home' },
    { label: 'Library', accessibilityLabel: 'Shared library', onPress },
    { label: 'Archive' },
    { label: 'Themes', href: '/themes' },
    { label: 'Examples' },
  ]
  const app = render(trail({ items, maxItems: 3, overflowLabel: 'More ancestors' }))
  const root = app.UNSAFE_root
  const trigger = root.findByType('GlassButtonView' as never)
  expect(trigger.props).toMatchObject({
    accessible: false,
    controlLabel: 'More ancestors',
    buttonVariant: 'plain',
    systemImage: 'ellipsis',
    style: { width: 44, height: 44 },
    menuItems: [
      {
        type: 'action',
        title: 'Library',
        accessibilityLabel: 'Shared library',
        disabled: false,
      },
      { type: 'action', title: 'Archive', disabled: true },
      { type: 'action', title: 'Themes', disabled: false },
    ],
  })
  const [library, archive, themes] = trigger.props.menuItems
  const select = (id: string) => fireEvent(trigger, 'menuAction', { nativeEvent: { id } })
  select('stale')
  select(archive.id)
  expect(onPress).not.toHaveBeenCalled()
  expect(openURL).not.toHaveBeenCalled()
  select(library.id)
  expect(onPress).toHaveBeenCalledOnce()
  expect(openURL).not.toHaveBeenCalled()
  select(themes.id)
  expect(openURL).toHaveBeenCalledExactlyOnceWith('/themes')
  expect(onPress).toHaveBeenCalledOnce()
  expect(textHost(root, 'Examples').props.accessibilityState).toMatchObject({
    selected: true,
  })
  expect(
    root.findAll(
      (node) =>
        typeof node.type === 'string' && node.props.accessibilityRole === 'menuitem'
    )
  ).toHaveLength(0)
})

test('resolves text sizes and colors from the active native theme', () => {
  const items = [{ label: 'Home', href: '/home' }, { label: 'Library' }]
  const app = render(trail({ items, size: 'sm' }))
  const currentStyle = () => style(textHost(app.UNSAFE_root, 'Library'))
  const light = currentStyle()
  expect(light.fontSize).toBeGreaterThan(0)
  expect(light.color).toBeTruthy()
  app.rerender(trail({ items, size: 'lg' }, 'dark'))
  expect(currentStyle().fontSize).toBeGreaterThan(light.fontSize)
  expect(currentStyle().color).not.toBe(light.color)
  app.rerender(trail({ items, size: 'lg' }, 'dark_accent'))
  expect(currentStyle().color).toBe('#eec001')
})

test('opens only the ancestor URL and ignores the current native destination', () => {
  const home = 'https://example.org/library'
  const onCurrentPress = vi.fn()
  const app = render(
    trail({
      items: [
        { label: 'Library', href: home },
        { label: 'Guides', href: home + '/guides', onPress: onCurrentPress },
      ],
    })
  )
  fireEvent.press(textHost(app.UNSAFE_root, 'Library'))
  const current = textHost(app.UNSAFE_root, 'Guides')
  expect(current.props.accessibilityState).toMatchObject({ selected: true })
  fireEvent.press(current)
  expect(openURL.mock.calls).toEqual([[home]])
  expect(onCurrentPress).not.toHaveBeenCalled()
})
