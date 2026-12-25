import type { Focusable } from './focusable'

export const registerFocusable = (_id: string, _input: Focusable) => () => {
  // noop focus is handed natively
}

export const unregisterFocusable = (_id: string) => {
  // noop focus is handed natively
}

export const focusFocusable = (_id: string, _select = false) => {
  // noop focus is handed natively
}
