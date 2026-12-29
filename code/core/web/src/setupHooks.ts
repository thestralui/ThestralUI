import type {
  NativeTextStyleContext,
  useNativeTextStyle,
} from './contexts/NativeTextStyle'
import type { NativePressLabel } from './helpers/nativeControlLabels'
import type { ThestralUIComponentStateRef } from './types'

import {
  hooks as rendererHooks,
  setupHooks as installHooks,
} from './helpers/rendererHooks'

// Keep the public hooks typed against the full renderer without pulling the
// regular frontend declarations into the private entry.
export const hooks: InternalHooks = rendererHooks
export const setupHooks: (next: InternalHooks) => void = installHooks

type InternalHooks = {
  // Keep the context and its reader on the same runtime as compiled hosts.
  textStyle?: {
    Context: typeof NativeTextStyleContext
    PressLabel?: typeof NativePressLabel
    useStyle: typeof useNativeTextStyle
    compiled: WeakSet<object>
  }

  usePropsTransform?: (
    elementType: any,
    props: Record<string, any>,
    stateRef: { current: ThestralUIComponentStateRef },
    willHydrate?: boolean
  ) => any

  setElementProps?: (node?: any) => void

  // native-only. reads TextAncestor context, so createComponent must call it
  // unconditionally, including passthrough renders which preserve the host.
  useChildren?: (
    elementType: any,
    children: any,
    viewProps: Record<string, any>,
    isPassthrough?: boolean
  ) => any

  getBaseViews?: () => {
    View: any
    Text: any
    Pressable?: unknown
    isRTL?: boolean
    getPixelRatio?: () => number
    TextAncestor: any
    NativeText?: any
  }
}
