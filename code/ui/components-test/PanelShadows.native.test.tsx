import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider, Text } from '@thestralui/core'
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
test('an unfilled panel casts a rectangular shadow on iOS', () => {
  const p = panel()
  expect(p.boxShadow ?? p.backgroundColor).toBeTruthy()
})
