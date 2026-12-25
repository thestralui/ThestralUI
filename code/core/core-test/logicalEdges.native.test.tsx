import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { getSafeArea } from '@thestralui/native'
import { StyleSheet } from 'react-native'
import { beforeEach, expect, test } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const frame = { x: 0, y: 0, width: 400, height: 800 }
const insets = { top: 18, left: 4, right: 11, bottom: 20 }
function update(top: number) {
  getSafeArea().set({
    didSetup: true,
    enabled: true,
    initialMetrics: { frame, insets: { ...insets, top } },
  })
}
beforeEach(() => update(18))
function show(child: React.ReactNode) {
  const screen = render(<ThestralUIProvider config={config}>{child}</ThestralUIProvider>)
  return (id = 'target') => StyleSheet.flatten(screen.getByTestId(id).props.style)
}
test('logical safe edges honor RTL', () => {
  const read = show(
    <View testID="target" direction="rtl" paddingStart="safe" marginEnd="safe" />
  )
  expect(read()).toMatchObject({ paddingStart: 11, marginEnd: 4 })
})
test('logical padding and margin start with the first value', () => {
  const read = show(
    <View testID="target" paddingInline="4px 12px" marginInline="3px 9px" />
  )
  expect(read()).toMatchObject({
    paddingStart: 4,
    paddingEnd: 12,
    marginStart: 3,
    marginEnd: 9,
  })
})
