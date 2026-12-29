import { act, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, style, ThestralUIProvider, View } from '@thestralui/core'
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
const piece = style({ paddingTop: 'safe' })
function show(child: React.ReactNode) {
  const screen = render(<ThestralUIProvider config={config}>{child}</ThestralUIProvider>)
  return (id = 'target') => StyleSheet.flatten(screen.getByTestId(id).props.style)
}
test('a safe style fragment reads each new inset', async () => {
  const read = show(<View testID="target" style={piece} />)
  expect(read().paddingTop).toBe(18)
  await act(async () => update(40))
  expect(read().paddingTop).toBe(40)
})
test('conditional safe values expand after selection', () => {
  const read = show(<View testID="target" paddingTop="2px disabled:safe" disabled />)
  expect(read().paddingTop).toBe(18)
})
