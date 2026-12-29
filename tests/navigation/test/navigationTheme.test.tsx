import {
  getNativeStackScreenOptions,
  getTabScreenOptions,
} from '../../../../apps/harness/src/adapters/reactNavigation'
import { createThestralUI, Theme, ThestralUIProvider } from '@thestralui/core'
import { ThemeUpdate } from '@thestralui/web/theme-update'
import { act } from 'react'
import TestRenderer from 'react-test-renderer'
import { expect, test } from 'vitest'
import { createNativeNavigationTheme, useNativeNavigationTheme } from '../src'

const light = { background: '#fffdfa', color: '#19202a' }
const dark = { background: '#171b21', color: '#fafbfc' }
const lightOcean = { background: '#e6f4fa', color: '#164862' }
const darkOcean = { background: '#142d3c', color: '#d4f2ff' }
const inverse = Object.defineProperty(
  { background: '#070809', color: '#fcfbfa' },
  Symbol.for('thestralui.theme.scheme'),
  { value: 'dark' }
)

const config = createThestralUI({
  themes: {
    light,
    dark,
    light_ocean: lightOcean,
    dark_ocean: darkOcean,
    light_inverse: inverse,
  },
  settings: { fastSchemeChange: true },
})

type TestConfig = typeof config

declare module '@thestralui/web' {
  interface ThestralUICustomConfig extends TestConfig {}
}

test('maps wrapped and literal semantic tokens to navigation colors', () => {
  const theme = createNativeNavigationTheme(
    {
      ...dark,
      background: { val: dark.background, variable: 'var(--background)' },
      'accent-background': '#ab7aef',
      accentBackground: '#ff0000',
      'border-color': { val: '#575361' },
      'placeholder-color': '#bbb3c4',
      'red-10': '#e56565',
    },
    'dark'
  )
  expect(theme.colors).toEqual({
    primary: '#ab7aef',
    background: dark.background,
    card: dark.background,
    text: dark.color,
    border: '#575361',
    notification: '#e56565',
    inactive: '#bbb3c4',
  })
  expect(theme.dark).toBe(true)
  const fontFamily =
    process.env.THESTRALUI_TARGET === 'web'
      ? 'system-ui, sans-serif'
      : process.env.TEST_NATIVE_PLATFORM === 'ios'
        ? 'System'
        : 'sans-serif'
  for (const font of ['regular', 'medium', 'bold', 'heavy'] as const) {
    expect(theme.fonts[font].fontFamily).toBeTruthy()
    expect(theme.fonts[font].fontFamily).toBe(fontFamily)
    expect(theme.fonts[font].fontWeight).toMatch(/^\d{3}$/)
  }
})

test('resolves the legacy palette and supplies colors for sparse themes', () => {
  const theme = createNativeNavigationTheme(
    {
      ...light,
      accentBackground: '#7530a1',
      borderColor: '#cac2cf',
      placeholderColor: '#62556b',
      red10: '#a52020',
    },
    'light'
  )
  expect(theme.colors).toMatchObject({
    primary: '#7530a1',
    border: '#cac2cf',
    inactive: '#62556b',
    notification: '#a52020',
  })
  const sparse = createNativeNavigationTheme(light, 'light')
  expect(sparse.colors).toMatchObject({
    primary: '#007aff',
    inactive: light.color,
    notification: '#007aff',
  })
  const fallbackLight = createNativeNavigationTheme({}, 'light')
  const fallbackDark = createNativeNavigationTheme({}, 'dark')
  for (const key of ['background', 'text', 'border'] as const) {
    expect(fallbackLight.colors[key]).toEqual(expect.any(String))
    expect(fallbackDark.colors[key]).toEqual(expect.any(String))
    expect(fallbackLight.colors[key]).not.toEqual(fallbackDark.colors[key])
  }
})

test('uses the application accent when a base palette also supplies accent-background', () => {
  const theme = createNativeNavigationTheme(
    { accent: { val: '#5b3fff' }, 'accent-background': '#155dfc' },
    'light'
  )
  expect(getTabScreenOptions(theme).tabBarActiveTintColor).toBe('#5b3fff')
})

test('applies the card, scene, title and control colors to each navigator', () => {
  const theme = createNativeNavigationTheme(light, 'light')
  const colors = {
    ...theme.colors,
    card: '#abcabc',
    primary: '#112266',
    inactive: '#abc123',
  }
  expect(getNativeStackScreenOptions({ colors })).toMatchObject({
    headerStyle: { backgroundColor: colors.card },
    headerTintColor: colors.primary,
    headerTitleStyle: { color: colors.text },
    headerLargeStyle: { backgroundColor: colors.card },
    headerLargeTitleStyle: { color: colors.text },
    contentStyle: { backgroundColor: colors.background },
  })
  expect(getTabScreenOptions({ colors })).toMatchObject({
    headerStyle: { backgroundColor: colors.card },
    headerTintColor: colors.primary,
    headerTitleStyle: { color: colors.text },
    tabBarStyle: {
      backgroundColor: colors.card,
      borderTopColor: colors.border,
      shadowColor: colors.border,
    },
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.inactive,
    sceneStyle: { backgroundColor: colors.background },
  })
  const { inactive, ...standardColors } = colors
  expect(inactive).not.toBe(colors.text)
  expect(getTabScreenOptions({ colors: standardColors }).tabBarInactiveTintColor).toBe(
    colors.text
  )
})

test('a mounted navigator follows scheme changes and nested palettes', async () => {
  function Screen({ theme }: ReturnType<typeof useNativeNavigationTheme>) {
    return theme.colors.text
  }
  function Navigator() {
    const current = useNativeNavigationTheme()
    const navigation = {
      ...current,
      nativeStackScreenOptions: getNativeStackScreenOptions(current.theme),
      tabScreenOptions: getTabScreenOptions(current.theme),
    }
    return <Screen {...navigation} />
  }

  const navigator = <Navigator />
  const render = (
    scheme: 'light' | 'dark',
    palette?: 'ocean' | 'inverse',
    background?: string
  ) => (
    <ThestralUIProvider config={config} defaultTheme={scheme}>
      <Theme name={palette}>
        <ThemeUpdate background={background}>{navigator}</ThemeUpdate>
      </Theme>
    </ThestralUIProvider>
  )
  function expectTheme(isDark: boolean, expected: typeof light) {
    const current = tree.root.findByType(Screen).props
    expect(current.theme).toMatchObject({
      dark: isDark,
      colors: { background: expected.background, text: expected.color },
    })
    expect(current.nativeStackScreenOptions.contentStyle).toMatchObject({
      backgroundColor: expected.background,
    })
    expect(current.tabScreenOptions.tabBarActiveTintColor).toBe(
      isDark ? '#0a84ff' : '#007aff'
    )
  }

  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(render('light'))
  })
  try {
    expectTheme(false, light)
    await act(async () => tree.update(render('light', 'ocean')))
    expectTheme(false, lightOcean)
    await act(async () => tree.update(render('dark', 'ocean')))
    expectTheme(true, darkOcean)
    await act(async () => tree.update(render('dark')))
    expectTheme(true, dark)
    await act(async () => tree.update(render('light', 'inverse')))
    expectTheme(true, inverse)
    await act(async () => tree.update(render('light', 'inverse', '#2b373b')))
    expectTheme(true, { ...inverse, background: '#2b373b' })
    await act(async () => tree.update(render('light', 'inverse', '#134055')))
    expectTheme(true, { ...inverse, background: '#134055' })
  } finally {
    await act(async () => tree.unmount())
  }
})
