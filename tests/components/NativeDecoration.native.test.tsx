import { cleanup, render } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, Theme, ThestralUIProvider } from 'thestralui/styling'
import { createThemeUpdateState } from 'thestralui/styling'
import { Circle, Square } from '@thestralui/ui/components/layout/shapes/index'
import { Skeleton } from '@thestralui/private-ui/skeleton'
import { StyleSheet, View } from 'react-native'
import { afterEach, expect, test, vi } from 'vitest'

vi.hoisted(() => {
  vi.stubEnv('TEST_NATIVE_PLATFORM', 'ios')
  Object.assign(require('react-native').Platform, { OS: 'ios', Version: 26 })
  const registry = (globalThis as any).expo.modules
  vi.stubGlobal('expo', {
    modules: {
      ...registry,
      ThestralComponents: { systemShapes: true, textRedaction: true },
    },
  })
})

const config = createThestralUI(defaultConfig)
afterEach(cleanup)

test('foreground paths follow the scheme and leave authored fills and child content intact', () => {
  const app = render(
    <ThestralUIProvider config={config} defaultTheme="dark">
      <View>
        <Circle backgroundColor="color" size={24} />
        <Square backgroundColor="color" size={36} />
        <Square backgroundColor="color" theme="light" size={24} />
        <Circle backgroundColor="#ff0000" size={24} />
        <Square backgroundColor="color" size={32} borderRadius={4} />
        <Circle backgroundColor="color" size={44}>
          <View testID="inside" />
        </Circle>
      </View>
    </ThestralUIProvider>
  )
  const shapes = app.root.findAllByType('SystemShapeView' as never)
  expect(shapes.map((shape) => shape.props.configuration)).toEqual([
    { circle: true, dark: true },
    { circle: false, dark: true },
  ])
  expect(app.getByTestId('inside')).toBeTruthy()
})

test('single line text placeholders keep their accessible label and respect custom sizes', () => {
  const app = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <View>
        <Skeleton shape="text" aria-label="Fetching orders" width={148} />
        <Skeleton shape="text" width={148} />
        <Skeleton shape="text" aria-label="Larger" size={32} />
        <Skeleton shape="text" aria-label="More" lines={3} />
      </View>
    </ThestralUIProvider>
  )
  const placeholders = app.root.findAllByType('SystemTextPlaceholderView' as never)
  expect(placeholders).toHaveLength(2)
  expect(placeholders[0].props).toMatchObject({
    configuration: { label: 'Fetching orders', dark: false },
    accessibilityLabel: 'Fetching orders',
    accessibilityState: { busy: true },
  })
  expect(placeholders[1].props).toMatchObject({
    configuration: { label: 'Loading', dark: false },
    accessibilityLabel: 'Loading',
    accessibilityState: { busy: true },
  })
})

test('foreground shapes honor a live color override and a custom root palette', () => {
  // The native test bundle owns its Theme context. Feed it the same layer
  // that ThemeUpdate creates without mounting the second bundle's provider.
  const layer = createThemeUpdateState({
    values: { color: '#cc0033' },
  }) as React.ComponentProps<typeof Theme>['_themeUpdate']
  const patched = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Theme _themeUpdate={layer}>
        <Circle testID="patched" backgroundColor="color" size={24} />
      </Theme>
    </ThestralUIProvider>
  )
  expect(patched.root.findAllByType('SystemShapeView' as never)).toHaveLength(0)
  const patchedFill = StyleSheet.flatten(
    patched.getByTestId('patched').props.style
  ).backgroundColor
  expect(patchedFill.dynamic?.light ?? patchedFill).toBe('#cc0033')
  patched.unmount()

  const branded = createThestralUI({
    ...defaultConfig,
    themes: {
      light: { ...defaultConfig.themes.light, color: '#aa1144' },
      dark: { ...defaultConfig.themes.dark, color: '#aa1144' },
    },
  })
  const app = render(
    <ThestralUIProvider config={branded} defaultTheme="dark">
      <Square testID="brand" backgroundColor="color" size={24} />
    </ThestralUIProvider>
  )
  expect(app.root.findAllByType('SystemShapeView' as never)).toHaveLength(0)
  const brandFill = StyleSheet.flatten(
    app.getByTestId('brand').props.style
  ).backgroundColor
  expect(brandFill.dynamic?.dark ?? brandFill).toBe('#aa1144')
})
