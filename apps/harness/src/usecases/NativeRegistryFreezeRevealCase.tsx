import { getNativeStyleEngine } from 'thestralui/styling'
import { Suspense, memo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Square, Theme } from 'thestralui'

const pending = new Promise<never>(() => {})
const Paint = memo(function Paint() {
  return <Square height={120} width={120} testID="freeze-swatch" bg="background" />
})
function Content({ paused }: { paused: boolean }) {
  if (paused) throw pending
  return <Paint />
}
export function NativeRegistryFreezeRevealCase() {
  const [green, switchTheme] = useState(false)
  const [paused, suspend] = useState(false)
  const theme = green ? 'green' : 'red'
  return (
    <View style={{ flex: 1, paddingTop: 70, backgroundColor: 'white', gap: 8 }}>
      <Text testID="freeze-engine">{getNativeStyleEngine() ? 'native' : 'react'}</Text>
      <Pressable
        accessibilityRole="button"
        testID="freeze-theme"
        onPress={() => switchTheme((v) => !v)}
      >
        <Text>Theme {theme}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        testID="freeze-toggle"
        onPress={() => suspend((v) => !v)}
      >
        <Text>{paused ? 'Reveal square' : 'Freeze square'}</Text>
      </Pressable>
      <Theme name={theme}>
        <Suspense fallback={null}>
          <Content paused={paused} />
        </Suspense>
      </Theme>
    </View>
  )
}
