import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { StyleSheet } from 'react-native'
import { expect, test } from 'vitest'
const base = getDefaultThestralUIConfig('native')
const config = createThestralUI({
  ...base,
  settings: { ...base.settings, defaultPosition: 'static', styleCompat: 'legacy' },
})
test('an explicit static positioning default leaves the nearest positioned ancestor in charge', () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <View testID="stack" width={40} />
    </ThestralUIProvider>
  )
  expect(StyleSheet.flatten(screen.getByTestId('stack').props.style).position).toBe(
    'static'
  )
})
test('a legacy native stack uses the configured shrinking and basis', () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <View testID="stack" flex={2} />
    </ThestralUIProvider>
  )
  expect(StyleSheet.flatten(screen.getByTestId('stack').props.style)).toMatchObject({
    flexGrow: 2,
    flexShrink: 1,
    flexBasis: 'auto',
  })
})
