// Alternate entry for a prebuilt Expo simulator shell with GlassEffect and RNScreens.
// The regular Detox app also runs this screen via its directUseCase registry.
import config from '../../src/thestralui.config'
import { setupBurnt, setupExpoUIMenu, setupSafeArea } from 'thestralui/native'
import { setupGestureHandler } from 'thestralui/gesture-handler'
import { registerRootComponent } from 'expo'
import { useFonts } from 'expo-font'
import { Platform, useColorScheme } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import { ThestralUIProvider } from 'thestralui'
import { onNativeControlFailure, validateNativeControls } from 'thestralui/styling'
import { NativeControlsCases } from './NativeControlsCases'

setupGestureHandler()
setupSafeArea()
setupExpoUIMenu()
setupBurnt()

// Visual runs use a release bundle, so explicitly fail them on any logged
// startup error or tripwire hit, even if it happened while evaluating imports.
onNativeControlFailure((error) => {
  throw error
})
validateNativeControls()

function Controls() {
  const scheme = useColorScheme() ?? 'light'
  const insets = useSafeAreaInsets()
  const [loaded, error] = useFonts(
    Platform.OS === 'android'
      ? {}
      : {
          Inter: require('@thestralui/font-inter/otf/Inter-Medium.otf'),
          InterBold: require('@thestralui/font-inter/otf/Inter-Bold.otf'),
        }
  )
  if (error) throw error
  return loaded ? (
    <ThestralUIProvider config={config} defaultTheme={scheme} insets={insets}>
      <NativeControlsCases />
    </ThestralUIProvider>
  ) : null
}

registerRootComponent(function NativeVisualApp() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Controls />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
})
