import { NativeTextStyleContext, useNativeTextStyle } from './contexts/NativeTextStyle'
import type { DocumentMarker } from './dom/DocumentMarker'
import { currentDocument } from './helpers/browserStyles'
import { NativePressLabel } from './helpers/nativeControlLabels'
import type { ThestralUIComponentStateRef } from './types'

export const hooks: InternalHooks & { currentDocument: typeof DocumentMarker.owner } = {
  currentDocument,
  ...(process.env.THESTRALUI_TARGET === 'native' && {
    textStyle: {
      Context: NativeTextStyleContext,
      PressLabel: NativePressLabel,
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
