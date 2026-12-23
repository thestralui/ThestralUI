import { getNativeCapabilities } from '@thestralui/web'
import { PlatformColor } from 'react-native'
import type { createNativeNavigationTheme } from './index'

// Native Stack supplies the theme's primary and text colors when the route
// omits them. Keep both defaults dynamic and let UIKit resolve their appearance.
export function systemStackTheme(theme: ReturnType<typeof createNativeNavigationTheme>) {
  if (getNativeCapabilities().platform !== 'ios') return theme
  // An explicit theme font would also override the title and back label in
  // the classic navigation bar. Empty styles preserve UIKit's standard fonts.
  const fonts = { regular: {}, medium: {}, bold: {}, heavy: {} } as typeof theme.fonts
  return {
    ...theme,
    fonts,
    colors: {
      ...theme.colors,
      primary: PlatformColor('systemBlueColor') as unknown as string,
      text: PlatformColor('labelColor') as unknown as string,
    },
  }
}
