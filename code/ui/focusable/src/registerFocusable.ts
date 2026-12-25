import type { Focusable } from './focusable'

export const registerFocusable: (id: string, input: Focusable) => () => void =
  (_id, _input) => () => {
    // noop focus is handed natively
  }

export const unregisterFocusable: (id: string) => void = (_id) => {
  // noop focus is handed natively
}

export const focusFocusable = (_id: string, _select = false) => {
  // noop focus is handed natively
}
