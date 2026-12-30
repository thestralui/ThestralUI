import type { Focusable } from '@thestralui/ui/behaviors/focus/focusable'
import type { Focusable as NativeFocusable } from '@thestralui/contracts/overlay/focus'
import { createFocusRegistry } from '@thestralui/native/overlay/focus-registry'

// The current package exposes free functions for one default host.
const registry = /* @__PURE__ */ createFocusRegistry()
export const registerFocusable: (id: string, input: Focusable) => () => void = (
  id,
  input
) => registry.registerFocusable(id, input as NativeFocusable)
export const unregisterFocusable: (id: string) => void = registry.unregisterFocusable
export const focusFocusable: (id: string, select?: boolean) => void =
  registry.focusFocusable
