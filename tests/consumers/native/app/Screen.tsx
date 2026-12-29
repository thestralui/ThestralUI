import { ThestralUIProvider, Text, View } from 'thestralui/styling'
import { createThestralUI } from 'thestralui'

const config = createThestralUI({ themes: { light: { color: '#125456' } } })

export default function Screen() {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <View>
        <Text testID="packed-title">Packed native screen</Text>
      </View>
    </ThestralUIProvider>
  )
}
