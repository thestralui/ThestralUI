import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { StyleSheet } from 'react-native'
const { SafeAreaFrameContext, SafeAreaInsetsContext } =
  require('react-native-safe-area-context') as typeof import('react-native-safe-area-context')
import { expect, test } from 'vitest'
import { setupSafeArea } from 'thestralui/native'
setupSafeArea()
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('a nested native safe area overrides root metrics without changing its siblings', () => {
  const insets = { top: 21, bottom: 17, left: 2, right: 3 }
  const frame = { x: 0, y: 0, width: 390, height: 844 }
  const screen = render(
    <SafeAreaFrameContext value={frame}>
      <SafeAreaInsetsContext value={insets}>
        <ThestralUIProvider config={config}>
          <View testID="window" paddingTop="safe" />
          <SafeAreaInsetsContext value={{ ...insets, top: 0 }}>
            <View testID="sheet" paddingTop="safe" marginTop="safe-area-top" />
          </SafeAreaInsetsContext>
        </ThestralUIProvider>
      </SafeAreaInsetsContext>
    </SafeAreaFrameContext>
  )
  const read = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style)
  expect(read('window').paddingTop).toBe(21)
  expect(read('sheet')).toMatchObject({ paddingTop: 0, marginTop: 0 })
})

test('a context inset reads the style as often as an explicit provider inset', () => {
  const reads = { context: 0, explicit: 0 }
  const style = (source: keyof typeof reads) => ({
    get paddingTop() {
      reads[source]++
      return 'safe' as const
    },
  })
  const insets = { top: 11, bottom: 17, left: 2, right: 3 }
  const frame = { x: 0, y: 0, width: 390, height: 844 }
  const screen = render(
    <SafeAreaFrameContext value={frame}>
      <SafeAreaInsetsContext value={insets}>
        <ThestralUIProvider config={config}>
          <View testID="context" style={style('context')} />
          <ThestralUIProvider config={config} insets={{ ...insets, top: 7 }}>
            <View testID="explicit" style={style('explicit')} />
          </ThestralUIProvider>
        </ThestralUIProvider>
      </SafeAreaInsetsContext>
    </SafeAreaFrameContext>
  )
  const top = (id: string) =>
    StyleSheet.flatten(screen.getByTestId(id).props.style).paddingTop
  expect([top('context'), top('explicit')]).toEqual([11, 7])
  expect(reads.context).toBe(reads.explicit)
})
