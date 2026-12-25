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

export const focusFocusable = (id: string, select = false) => {
  const entries = InputsMap.get(id)
  // A global ID alone cannot disambiguate two mounted windows.
  const input = entries?.size === 1 ? entries.values().next().value : undefined
  if (!input) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('No input found for id', id)
    }
    return
  }
  if (select || !input.focusAndSelect) {
    input.focus()
  } else {
    input.focusAndSelect()
  }
}
