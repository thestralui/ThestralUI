import { getNativeCapabilities } from '@thestralui/web'
import * as ReactNative from 'react-native'
import type { createNativeNavigationTheme } from './index'

import { stackTheme } from './nativeStackTheme'
export function systemStackTheme(theme: ReturnType<typeof createNativeNavigationTheme>) {
  if (getNativeCapabilities().platform !== 'ios') return theme
  return stackTheme(theme, ReactNative)
}
