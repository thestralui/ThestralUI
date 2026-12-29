import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import * as ReactNative from '../../../styling/ports/native-host'
import type { createNativeNavigationTheme } from './use-native-navigation-theme'

import { stackTheme } from '../../../runtime/ports/stack-theme'
export function systemStackTheme(theme: ReturnType<typeof createNativeNavigationTheme>) {
  if (getNativeCapabilities().platform !== 'ios') return theme
  return stackTheme(theme, ReactNative)
}
