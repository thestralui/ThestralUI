import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Input } from '@thestralui/input'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = 'ios'
})

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('UIKit keeps the decimal key for numeric and the integer keypad for number-pad', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Input native keyboardType="numeric" />
      <Input native keyboardType="number-pad" />
      <Input native keyboardType="decimal-pad" />
    </ThestralUIProvider>
  )
  expect(
    page.UNSAFE_root.findAllByType('SystemInputView' as never).map(
      (node) => node.props.configuration.keyboardType
    )
  ).toEqual(['decimal-pad', 'number-pad', 'decimal-pad'])
})
