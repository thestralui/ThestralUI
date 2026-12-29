import type { Focusable } from './focusable'
import type { Focusable as NativeFocusable } from './focus-port'
import { createFocusRegistry } from './focusRegistry.native'

// The current package exposes free functions for one default host.
const registry = /* @__PURE__ */ createFocusRegistry()
export const registerFocusable: (id: string, input: Focusable) => () => void = (
  id,
  input
) => registry.registerFocusable(id, input as NativeFocusable)
export const unregisterFocusable: (id: string) => void = registry.unregisterFocusable
export const focusFocusable: (id: string, select?: boolean) => void =
  registry.focusFocusable
