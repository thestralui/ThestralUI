import { render } from '@testing-library/react-native'
import { Text } from 'react-native'
import { test, expect } from 'vitest'
import {
  createThestralUI,
  ThestralUIProvider,
  useTheme,
  useThemeName,
  Theme,
} from 'thestralui/styling'
import { setAuthoredThemeScheme } from '@thestralui/ui/styling/theme/themes'
function Read() {
  const theme = useTheme()
  return <Text>{useThemeName() + '/' + theme.color?.val}</Text>
}
test('the default root without config uses the registered first palette', () => {
  createThestralUI({ themes: { custom: { color: 'red' }, light: { color: 'blue' } } })
  const tree = render(
    <ThestralUIProvider>
      <Read />
    </ThestralUIProvider>
  )
  expect(tree.getByText('custom/red')).toBeTruthy()
})
test('an unavailable light or dark preference falls back to an installed palette', () => {
  const config = createThestralUI({ themes: { night: { color: 'red' } } })
  const tree = render(
    <ThestralUIProvider defaultTheme="dark" config={config}>
      <Read />
    </ThestralUIProvider>
  )
  expect(tree.getByText('night/red')).toBeTruthy()
})
test('the name of a nested root is absolute, even if a relative palette exists', () => {
  const config = createThestralUI({
    themes: {
      outer: { color: 'red' },
      outer_inner: { color: 'blue' },
      inner: { color: 'purple' },
    },
  })
  const tree = render(
    <ThestralUIProvider defaultTheme="outer" config={config}>
      <ThestralUIProvider defaultTheme="inner" config={config}>
        <Read />
      </ThestralUIProvider>
    </ThestralUIProvider>
  )
  expect(tree.getByText('inner/purple')).toBeTruthy()
})
test('providers keep their own palettes while switching between configurations', () => {
  const first = createThestralUI({
    themes: { light: { color: 'orange' }, light_sky: { color: 'cyan' } },
  })
  const second = createThestralUI({
    themes: { light: { color: 'red' }, light_sky: { color: 'blue' } },
  })
  const screen = (config: typeof first) => (
    <ThestralUIProvider config={config}>
      <Theme name="sky">
        <Read />
      </Theme>
    </ThestralUIProvider>
  )
  const tree = render(screen(first))
  expect(tree.getByText('light_sky/cyan')).toBeTruthy()
  tree.rerender(screen(second))
  expect(tree.getByText('light_sky/blue')).toBeTruthy()
})
test('relative theme lookup falls back through the effective authored scheme', () => {
  const config = createThestralUI({
    themes: {
      night: setAuthoredThemeScheme({ color: 'purple' }, 'dark'),
      night_card: { color: 'cyan' },
      dark_sky: { color: 'black' },
      sky: { color: 'blue' },
    },
  })
  const tree = render(
    <ThestralUIProvider config={config}>
      <Theme name="card">
        <Theme name="sky">
          <Read />
        </Theme>
      </Theme>
    </ThestralUIProvider>
  )
  expect(tree.getByText('dark_sky/black')).toBeTruthy()
})
