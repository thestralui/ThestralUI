import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, Text } from '@thestralui/core'
import { useNativeControlLabel } from '@thestralui/web/internal-runtime'
import { Label } from 'thestralui'
import { render } from '@testing-library/react-native'
import { test, expect } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
function Association() {
  return <Text testID="linked">{useNativeControlLabel('aria-labelledby:external')}</Text>
}
test('nativeID captions supply names to external labelled-by consumers', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Label nativeID="external">Name</Label>
      <Association />
    </ThestralUIProvider>
  )
  expect(page.getByTestId('linked').props.children).toBe('Name')
})
