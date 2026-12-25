import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { expect, test } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test.each([
  ['clamp(calc(10px + 10px), 8px, 32px)', 20],
  ['clamp(5px, 48px, calc(10px + 20px))', 30],
  ['clamp(44px, 28px, 20px)', 44],
] as const)('native width %s follows CSS bounds', (width, expected) => {
  const page = render(
    <ThestralUIProvider config={config}>
      <View width={width} testID="box" />
    </ThestralUIProvider>
  )
  expect(page.getByTestId('box').props.style.width).toBe(expected)
})
