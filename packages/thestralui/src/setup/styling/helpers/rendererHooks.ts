import { NativeTextStyleContext, useNativeTextStyle } from '../contexts/NativeTextStyle'
import { NativePressLabel } from './nativeControlLabels'
import { currentRuntime } from '../runtime'

export const hooks: object = {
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
export const setupHooks: {
  (next: Record<string, any>): void
  (): { presentationContext?: object } | undefined
} = (next?: Record<string, unknown>) =>
  next ? void Object.assign(hooks, next) : currentRuntime()
