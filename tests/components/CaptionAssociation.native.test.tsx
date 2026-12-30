import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, Text } from 'thestralui/styling'
import { useNativeControlLabel } from '@thestralui/ui/behaviors/accessibility/nativeControlLabels'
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
