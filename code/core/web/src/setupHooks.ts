import { NativeTextStyleContext, useNativeTextStyle } from './contexts/NativeTextStyle'
import type { ThestralUIComponentStateRef } from './types'

export const hooks: InternalHooks = {
  ...(process.env.THESTRALUI_TARGET === 'native' && {
    textStyle: {
      Context: NativeTextStyleContext,
      useStyle: useNativeTextStyle,
      compiled: new WeakSet<object>(),
    },
  }),
}

// internal hooks setup
export function setupHooks(next: InternalHooks) {
  Object.assign(hooks, next)
}

type InternalHooks = {
  // Keep the context and its reader on the same runtime as compiled hosts.
  textStyle?: {
    Context: typeof NativeTextStyleContext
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
  // unconditionally every render — including passthrough renders, where the
  // implementation returns early right after its hook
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
