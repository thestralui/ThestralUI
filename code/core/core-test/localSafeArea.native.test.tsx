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
test('a modal provider owns its safe area independently of the window', () => {
  const read = show(
    <>
      <View testID="root" paddingTop="safe" />
      <ThestralUIProvider config={config} insets={{ ...insets, top: 0, bottom: 9 }}>
        <View testID="target" paddingTop="safe" marginBottom="safe-area-bottom" />
      </ThestralUIProvider>
    </>
  )
  expect(read('root').paddingTop).toBe(18)
  expect(read()).toMatchObject({ paddingTop: 0, marginBottom: 9 })
})
