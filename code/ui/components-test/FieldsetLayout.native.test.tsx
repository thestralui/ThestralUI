import { cleanup, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { Fieldset } from 'thestralui'
import { afterEach, expect, test } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
afterEach(cleanup)

test('native fieldset wraps literal runs in text hosts', () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <Fieldset testID="group">
        Contact {2}
        <View />
      </Fieldset>
    </ThestralUIProvider>
  )
  expect(screen.getByText('Contact 2').type).toBe('Text')
})
