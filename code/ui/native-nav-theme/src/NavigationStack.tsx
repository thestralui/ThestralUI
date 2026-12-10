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
  return (
    <ThemeProvider value={theme}>
      <Stack
        activityEnabled={1}
        screenLayout={screenLayout}
        screenOptions={{
          headerShown: false,
          headerBackButtonDisplayMode: 'minimal',
          gestureEnabled: true,
          animation: preferCrossFade ? 'fade' : reducedMotion ? 'none' : 'default',
        }}
      >
        {screens?.map((name) => (
          <Stack.Screen name={name} key={name} />
        ))}
      </Stack>
    </ThemeProvider>
  )
}
