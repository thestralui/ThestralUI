// used for focusing on native

import type { Focusable } from './focusable'

const InputsMap = new Map<string, Set<Focusable>>()

export const registerFocusable = (id: string, input: Focusable) => {
  if (process.env.NODE_ENV === 'development') {
    if (InputsMap.has(id)) {
      console.warn(`Warning, duplicate ID for input: ${id}`)
    }
  }
  const entries = InputsMap.get(id) ?? new Set<Focusable>()
  entries.add(input)
  InputsMap.set(id, entries)
  return () => {
    entries.delete(input)
    if (!entries.size && InputsMap.get(id) === entries) InputsMap.delete(id)
  }
}

export const unregisterFocusable = (id: string) => {
  InputsMap.delete(id)
}

export const focusFocusable = (id: string, select?: boolean) => {
  const entries = InputsMap.get(id)
  // A global ID alone cannot disambiguate two mounted windows.
  const input = entries?.size === 1 ? entries.values().next().value : undefined
  if (!input) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('No input found for id', id)
    }
    return
  }
  // A disabled control still owns its ID. A label press must neither
  // dispatch an edit nor fall through to another control with that ID.
  if ('disabled' in input && input.disabled) return
  // An omitted argument is a label activation. Explicit false always
  // focuses without toggling, including first-invalid form navigation.
  if (select === undefined && 'activate' in input && typeof input.activate === 'function')
    input.activate()
  else if (select && input.focusAndSelect) input.focusAndSelect()
  else input.focus()
}
