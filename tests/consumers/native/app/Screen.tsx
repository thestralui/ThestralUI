import { ThestralUIProvider, Text, View, createThestralUI } from '@thestralui/core'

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
