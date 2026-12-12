import { fireEvent, render } from '@testing-library/react-native'
import { Breadcrumbs, type BreadcrumbsProps } from '@thestralui/breadcrumbs'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, Theme, ThestralUIProvider } from '@thestralui/core'
import type { ReactTestInstance } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const openURL = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))
vi.mock('react-native', async (original) => ({
  ...(await original<typeof import('react-native')>()),
  Linking: { openURL },
}))

const base = getDefaultThestralUIConfig('native')
const config = createThestralUI({
  ...base,
  themes: {
    ...base.themes,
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
  expect(link.props.accessibilityRole).toBe('link')
  expect(link.props.accessibilityLabel).toBe('Workspace home')
  fireEvent.press(link)
  expect(onPress).toHaveBeenCalledOnce()
  const current = textHost(root, 'Settings')
  expect(current.props.accessibilityState).toMatchObject({ selected: true })
  const separator = root.findAll(
    (node) => typeof node.type === 'string' && node.props.testID === 'symbol-left'
  )[0]
  expect(separator.props.accessibilityElementsHidden).toBe(true)
  expect(separator.props.importantForAccessibility).toBe('no-hide-descendants')
})

test('opens the native overflow and activates a hidden destination once', () => {
  const onPress = vi.fn()
  const items = [
    { label: 'Home', href: '/home' },
    { label: 'Library', onPress },
    { label: 'Themes', href: '/themes' },
    { label: 'Examples' },
  ]
  const app = render(trail({ items, maxItems: 3, overflowLabel: 'More ancestors' }))
  const root = app.UNSAFE_root
  const trigger = () =>
    root.find(
      (node) =>
        typeof node.type === 'string' &&
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'More ancestors'
    )
  expect(trigger().props.accessibilityRole).toBe('button')
  expect(trigger().props.accessibilityState).toMatchObject({ expanded: false })
  fireEvent.press(trigger())
  expect(trigger().props.accessibilityState).toMatchObject({ expanded: true })
  const choice = textHost(root, 'Library')
  for (const action of [trigger(), choice]) {
    expect(style(action).minHeight).toBeGreaterThanOrEqual(44)
    expect(style(action).minWidth).toBeGreaterThanOrEqual(44)
  }
  expect(choice.props.accessibilityRole).toBe('menuitem')
  fireEvent.press(choice)
  expect(onPress).toHaveBeenCalledOnce()
  expect(trigger().props.accessibilityState).toMatchObject({ expanded: false })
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
