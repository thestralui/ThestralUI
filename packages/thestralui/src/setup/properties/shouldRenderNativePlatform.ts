import { getNativeCapabilities } from '../constants/index'
import {
  selectNativePlatform,
  type NativeValue,
  type ExplicitNativePlatform,
} from '@thestralui/core/controls/platform'

export type {
  NativeValue,
  ExplicitNativePlatform,
  NativePlatform,
} from '@thestralui/core/controls/platform'

/**
 *
 * takes in what user has inputted the native-supporting component and returns the name of the native platform we should render
 *
 * @example ['android'] => 'android' (when current platform is android)
 * @example ['android'] => null      (when current platform is not android)
 * @example ['mobile']  => 'ios'     (when current platform is ios)
 *
 * @param nativeProp the platforms your user is requesting you to use
 */
export function shouldRenderNativePlatform(
  nativeProp?: NativeValue
): ExplicitNativePlatform | null {
  if (!nativeProp) return null
  const platform =
    process.env.THESTRALUI_TARGET === 'web' ? 'web' : getNativeCapabilities().platform
  return selectNativePlatform(nativeProp, platform)
}
