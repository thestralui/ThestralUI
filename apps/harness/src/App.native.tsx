import { getGestureHandler } from '@thestralui/native'
import { setupGestureHandler } from '@thestralui/native/setup-gesture-handler'
import { useFonts } from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect, useState } from 'react'
import { Linking, LogBox, Platform, ScrollView, Text, useColorScheme } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { KeyboardProvider } from 'react-native-keyboard-controller'
import { LaunchArguments } from 'react-native-launch-arguments'
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { PortalProvider } from 'react-native-teleport'
import { Button, ThestralUIProvider, YStack } from 'thestralui'
import config from './thestralui.config'
import { useCases } from './usecases'

const args = LaunchArguments.value<{
  directUseCase?: string
  initialTestCase?: string
  disableKeyboardController?: boolean
  disableGestureHandler?: boolean
  disableSheetGestureHandler?: boolean
  disablePressEventsKeepSheet?: boolean
}>()

// Launch arguments on Android and iOS can arrive as numbers or strings.
function enabled(value: unknown) {
  return value === true || value === 1 || value === '1' || value === 'true'
}

if (enabled(args.disablePressEventsKeepSheet)) {
  setupGestureHandler({ pressEvents: false, sheet: true })
} else if (enabled(args.disableSheetGestureHandler)) {
  setupGestureHandler({ pressEvents: true, sheet: false })
} else if (enabled(args.disableGestureHandler)) {
  getGestureHandler().disable()
}

LogBox.ignoreAllLogs()
SplashScreen.hideAsync()

const navigationCases = [
  'SelectAndroidOnPress',
  'SelectMultipleCase',
  'NestedPressExclusive',
]

function Cases() {
  const [name, setName] = useState(args.directUseCase ?? args.initialTestCase)
  const [expanded, setExpanded] = useState(false)
  const [generation, remount] = useState(0)

  useEffect(() => {
    const listener = Linking.addEventListener('url', ({ url }) => {
      if (url === 'thestralui-test-app://remount') remount((count) => count + 1)
    })
    return () => listener.remove()
  }, [])

  if (name) {
    if (!Object.hasOwn(useCases, name))
      return <Text testID="direct-usecase-not-found">Unknown test case: {name}</Text>
    const Fixture = useCases[name]
    // The keyboard form pins its action to the screen and manages its own scroll area.
    if (args.directUseCase || name === 'KeyboardAvoidingViewCase') {
      return (
        <>
          <Fixture key={generation} />
          <Text testID="e2e-remount-count" style={{ position: 'absolute', top: -1000 }}>
            {generation}
          </Text>
        </>
      )
    }
    return (
      <ScrollView>
        <YStack items="center" justify="center" bg="background">
          <YStack minW={200} maxW={600} items="center" p="4">
            <Fixture />
          </YStack>
        </YStack>
      </ScrollView>
    )
  }

  return (
    <ScrollView testID="home-scroll-view">
      <YStack padding="4" gap="2">
        <Text testID="home-title">Test App</Text>
        <Button testID="toggle-test-cases" onPress={() => setExpanded(!expanded)}>
          All Test Cases
        </Button>
        {expanded && (
          <>
            {navigationCases.map((page) => (
              <Button
                key={page}
                testID={`detox-nav-${page}`}
                onPress={() => setName(page)}
              >
                {page}
              </Button>
            ))}
            {Object.keys(useCases).map((page) => (
              <Button
                key={page}
                testID={`test-case-${page}`}
                onPress={() => setName(page)}
              >
                {page}
              </Button>
            ))}
          </>
        )}
      </YStack>
    </ScrollView>
  )
}

function NativeHarness({ theme }: { theme: string }) {
  const insets = useSafeAreaInsets()
  return (
    <ThestralUIProvider config={config} defaultTheme={theme} insets={insets}>
      <SafeAreaView style={{ flex: 1 }}>
        <Cases />
      </SafeAreaView>
    </ThestralUIProvider>
  )
}

export default function App() {
  const theme = useColorScheme() ?? 'light'
  const [loaded] = useFonts({
    Inter: require('@thestralui/font-inter/otf/Inter-Medium.otf'),
    InterBold: require('@thestralui/font-inter/otf/Inter-Bold.otf'),
    SheetStatusSymbols: require('./assets/SheetStatusSymbols.ttf'),
  })
  if (!loaded) return null

  const screen = (
    <PortalProvider>
      <SafeAreaProvider>
        <NativeHarness theme={theme} />
      </SafeAreaProvider>
    </PortalProvider>
  )
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {enabled(args.disableKeyboardController) ? (
        screen
      ) : (
        // On iOS, preloading focuses a hidden text field before the user requests a keyboard.
        <KeyboardProvider preload={Platform.OS !== 'ios'}>{screen}</KeyboardProvider>
      )}
    </GestureHandlerRootView>
  )
}
