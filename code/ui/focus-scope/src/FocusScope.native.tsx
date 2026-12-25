import { createRefComponent } from '@thestralui/compose-refs'
import React from 'react'

import type { FocusScopeProps } from './types'

export const FocusScope = createRefComponent((props: FocusScopeProps, _ref) => {
  return props.children as any
})

// The native host owns focus traversal. Retain the public hook's ref contract
// without forwarding DOM-only trapping or auto-focus props to that host.
export function useFocusScope(
  _props: FocusScopeProps,
  forwardedRef?: React.Ref<unknown>
): { ref?: React.Ref<unknown> } {
  return { ref: forwardedRef }
}
export type { FocusScopeProps }
