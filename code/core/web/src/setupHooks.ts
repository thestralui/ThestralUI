import type { ThestralUIComponentStateRef } from './types'

export const hooks: InternalHooks = {}

// internal hooks setup
export function setupHooks(next: InternalHooks) {
  Object.assign(hooks, next)
}

type InternalHooks = {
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
