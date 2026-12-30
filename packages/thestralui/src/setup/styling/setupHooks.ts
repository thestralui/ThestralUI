import {
  NativeTextStyleContext,
  useNativeTextStyle,
} from '@thestralui/ui/styling/NativeTextStyle'
import { NativePressLabel } from '@thestralui/ui/behaviors/accessibility/nativeControlLabels'
import { currentRuntime } from '@thestralui/ui/runtime/runtime'

import { hooks } from '@thestralui/ui/styling/hosts'
export { hooks }
const base = {
  ...(process.env.THESTRALUI_TARGET === 'native' && {
    textStyle: {
      Context: NativeTextStyleContext,
      PressLabel: NativePressLabel,
      useStyle: useNativeTextStyle,
      compiled: new WeakSet<object>(),
    },
  }),
}

// Both module formats use the same provider context. A read before mount
// must not install a runtime. Keep the public style type graph out of this entry.
export const setupHooks: (next: typeof hooks) => void = (
  next?: Record<string, unknown>
) =>
  next
    ? process.env.THESTRALUI_TARGET === 'native'
      ? void Object.assign(hooks, base, next)
      : void Object.assign(hooks, next)
    : currentRuntime()
