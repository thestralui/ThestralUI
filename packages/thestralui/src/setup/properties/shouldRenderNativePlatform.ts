import { currentRuntime } from '@thestralui/ui/runtime/runtime'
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

// Resolve the explicit prop first, including false and non-matching lists.
// Some mobile controls opt in by default, or only after adapter registration.
export function shouldRenderNativePlatform(
  nativeProp?: NativeValue,
  fallback?: boolean | (() => boolean)
): ExplicitNativePlatform | null {
  if (process.env.THESTRALUI_TARGET === 'web') {
    return nativeProp === true ||
      nativeProp === 'web' ||
      (Array.isArray(nativeProp) && nativeProp.includes('web'))
      ? 'web'
      : null
  }
  const requested =
    nativeProp ??
    currentRuntime()?.systemUi?.nativeDesign ??
    (typeof fallback === 'function' ? fallback() : fallback)
  return requested
    ? selectNativePlatform(requested, getNativeCapabilities().platform)
    : null
}
