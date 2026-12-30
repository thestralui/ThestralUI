import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { View as Host } from 'react-native'
import { render } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('the render callback receives documented interaction flags directly', () => {
  const inspect = vi.fn()
  render(
    <ThestralUIProvider config={config}>
      <View
        disabled
        render={(_props, state) => {
          inspect(state)
          return <Host />
        }}
      />
    </ThestralUIProvider>
  )
  expect(inspect.mock.lastCall?.[0]).toMatchObject({
    disabled: true,
    press: false,
    hover: false,
    focus: false,
  })
})
