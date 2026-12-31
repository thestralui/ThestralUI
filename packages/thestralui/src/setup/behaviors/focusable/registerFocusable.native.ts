import type { Focusable } from '@thestralui/ui/behaviors/focus/focusable'
import type { Focusable as NativeFocusable } from '@thestralui/contracts/overlay/focus'
import { installNativeOwners } from '../../native/owners'

export const registerFocusable = (id: string, input: Focusable) =>
  installNativeOwners().focus.registerFocusable(id, input as NativeFocusable)

export const unregisterFocusable = (id: string) =>
  installNativeOwners().focus.unregisterFocusable(id)

export const focusFocusable = (id: string, select?: boolean) =>
  installNativeOwners().focus.focusFocusable(id, select)
