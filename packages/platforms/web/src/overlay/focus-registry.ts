import type { Focusable } from '../../../../contracts/src/overlay/focus'

// The browser resolves label targets without a registry.
export const registerFocusable: (id: string, input: Focusable) => () => void =
  (_id, _input) => () => {}

export const unregisterFocusable: (id: string) => void = (_id) => {}

export const focusFocusable = (_id: string, _select = false) => {}
