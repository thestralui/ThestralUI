import type { NativeValue } from '@thestralui/core/controls/platform'
import { shouldRenderNativePlatform } from '../../runtime/ports/control-mode'

/** Resolve once at the root. Pass this boolean to every nested control. */
export function useLook(native?: NativeValue) {
  return !!shouldRenderNativePlatform(native, true)
}
