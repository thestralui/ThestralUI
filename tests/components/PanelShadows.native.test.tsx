import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, Text } from 'thestralui/styling'
import { Surface } from 'thestralui'
import { render } from '@testing-library/react-native'
import { test, expect, vi } from 'vitest'
vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
const config = createThestralUI(defaultConfig)
function panel() {
  const page = render(
    <ThestralUIProvider config={config}>
      <Surface elevated testID="panel">
        <Text>Raised</Text>
      </Surface>
    </ThestralUIProvider>
  )
  return Object.assign({}, ...[page.getByTestId('panel').props.style].flat(Infinity))
}
if (process.env.TEST_NATIVE_PLATFORM === 'android') {
  test('elevation casts a platform shadow on Android', () => {
    expect(panel().boxShadow).toMatchObject([{ offsetX: 0, offsetY: 2, blurRadius: 8 }])
  })
} else {
  test('an unfilled panel casts a rectangular shadow on iOS', () => {
    const p = panel()
    expect(p.boxShadow).toMatchObject([{ offsetX: 0, offsetY: 2, blurRadius: 8 }])
    expect(p.shadowOpacity).toBe(0)
  })
}

test('the composable elevation facet retains its public shadow parameters', async () => {
  const { elevated } = await import('thestralui/facets')
  expect(elevated.true).toMatchObject({
    shadowColor: 'shadow-color',
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    shadowOpacity: 0,
  })
})
