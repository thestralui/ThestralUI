import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View, styled } from '@thestralui/core'
import { render } from '@testing-library/react-native'
import { expect, test } from 'vitest'
import { StyleSheet } from 'react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const Panel = styled(View, { visibility: 'hidden', opacity: 0.8 })
test('visible restores authored opacity without retaining hidden pointer rules', () => {
  const screen = render(
    <ThestralUIProvider config={config}>
      <Panel testID="panel" visibility="visible" />
    </ThestralUIProvider>
  )
  const style = StyleSheet.flatten(screen.getByTestId('panel').props.style)
  expect(style?.opacity).toBe(0.8)
  expect(style?.pointerEvents).toBeUndefined()
})
