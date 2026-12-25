import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { StyleSheet } from 'react-native'
import { expect, test } from 'vitest'

const base = getDefaultThestralUIConfig('native')
const config = createThestralUI({
  ...base,
  settings: { ...base.settings, styleCompat: 'web' },
})

test('a native web-compatible host keeps the authored flex and resolved longhands', () => {
  const frame = render(
    <ThestralUIProvider config={config}>
      <View testID="stack" flex={2} width={58} />
    </ThestralUIProvider>
  )
  expect(StyleSheet.flatten(frame.getByTestId('stack').props.style)).toMatchObject({
    width: 58,
    flex: 2,
    flexGrow: 2,
    flexShrink: 1,
    flexBasis: 0,
  })
})
