import { getNativeCapabilities } from '@thestralui/web'
import * as ReactNative from 'react-native'
import type { createNativeNavigationTheme } from './index'

// Native Stack supplies the theme's primary and text colors when the route
// omits them. Use dynamic system ink only when UIKit shares the app scheme.
export function systemStackTheme(theme: ReturnType<typeof createNativeNavigationTheme>) {
  if (getNativeCapabilities().platform !== 'ios') return theme
  const device =
    'Appearance' in ReactNative ? ReactNative.Appearance?.getColorScheme?.() : undefined
  const mismatch = device != null && theme.dark !== (device === 'dark')
  // An explicit theme font would also override the title and back label in
  // the classic navigation bar. Empty styles preserve UIKit's standard fonts.
  const fonts = { regular: {}, medium: {}, bold: {}, heavy: {} } as typeof theme.fonts
  return {
    ...theme,
    fonts,
    colors: mismatch
      ? theme.colors
      : {
          ...theme.colors,
          primary: ReactNative.PlatformColor('systemBlueColor') as unknown as string,
          text: ReactNative.PlatformColor('labelColor') as unknown as string,
        },
  }
}
