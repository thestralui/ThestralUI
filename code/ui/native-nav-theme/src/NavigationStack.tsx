import { useContext } from 'react'
import { ExpandedSplit } from './navigationLayout'
import { Platform } from './navigationPrimitives'
import { screenLayout } from './screenLayout'
import { useStackHosts } from './stackHosts'
import { useNativeNavigationTheme } from './index'

export interface NavigationStackProps {
  screens?: readonly string[]
  reducedMotion?: boolean
  preferCrossFade?: boolean
}

/** Expo Router owns the stack. Each route configures its bar using NavigationBar. */
export function NavigationStack({
  screens,
  reducedMotion,
  preferCrossFade,
}: NavigationStackProps) {
  const { Stack, ThemeProvider } = useStackHosts()
  const { theme } = useNativeNavigationTheme()
  const expanded = useContext(ExpandedSplit)
  // Sliding the detail pane exposes the previous route beside the fixed rail.
  const transition = expanded && Platform.OS === 'android' ? 'fade' : 'default'
  return (
    <ThemeProvider value={theme}>
      <Stack
        activityEnabled={1}
        screenLayout={screenLayout}
        screenOptions={{
          headerShown: false,
          headerBackButtonDisplayMode: 'minimal',
          gestureEnabled: true,
          animation: preferCrossFade ? 'fade' : reducedMotion ? 'none' : transition,
        }}
      >
        {screens?.map((name) => (
          <Stack.Screen name={name} key={name} />
        ))}
      </Stack>
    </ThemeProvider>
  )
}
