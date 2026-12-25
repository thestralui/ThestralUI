import { cleanup, render } from '@testing-library/react-native'
import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Circle, Square } from '@thestralui/shapes'
import { Skeleton } from '@thestralui/skeleton'
import { View } from 'react-native'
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
        <Skeleton shape="text" aria-label="Larger" size={32} />
        <Skeleton shape="text" aria-label="More" lines={3} />
      </View>
    </ThestralUIProvider>
  )
  const placeholders = app.root.findAllByType('SystemTextPlaceholderView' as never)
  expect(placeholders).toHaveLength(1)
  expect(placeholders[0].props).toMatchObject({
    configuration: { label: 'Fetching orders', dark: false },
    accessibilityLabel: 'Fetching orders',
    accessibilityState: { busy: true },
  })
})
