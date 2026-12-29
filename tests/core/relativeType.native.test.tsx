import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, Text } from '@thestralui/core'
import { expect, test } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('native em measures the final font regardless of argument order', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Text paddingLeft="1.5em" fontSize={24} testID="run">
        Caption
      </Text>
    </ThestralUIProvider>
  )
  expect(page.getByTestId('run').props.style.paddingLeft).toBe(36)
})
test('native em uses an enclosing text size when no local size is supplied', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Text fontSize={24}>
        <Text paddingLeft="1.5em" testID="run">
          Caption
        </Text>
      </Text>
    </ThestralUIProvider>
  )
  expect(page.getByTestId('run').props.style.paddingLeft).toBe(36)
})
