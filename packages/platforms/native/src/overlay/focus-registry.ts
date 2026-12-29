import type { Focus, Focusable } from '../../../../contracts/src/overlay/focus'

// Each native host owns its bindings. Cleanup from a replaced control must
// leave the new control registered, even if both used the same ID.
export function createFocusRegistry(): Pick<
  Focus,
  'registerFocusable' | 'unregisterFocusable' | 'focusFocusable'
> {
  const inputs = new Map<string, Set<Focusable>>()

  const registerFocusable = (id: string, input: Focusable) => {
    if (process.env.NODE_ENV === 'development') {
      if (inputs.has(id)) {
        console.warn(`Warning, duplicate ID for input: ${id}`)
      }
    }
    const entries = inputs.get(id) ?? new Set<Focusable>()
    entries.add(input)
    inputs.set(id, entries)
    return () => {
      entries.delete(input)
      if (!entries.size && inputs.get(id) === entries) inputs.delete(id)
    }
  }

  const unregisterFocusable = (id: string) => {
    inputs.delete(id)
  }

  const focusFocusable = (id: string, select?: boolean) => {
    const entries = inputs.get(id)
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
    if (input.disabled) return
    // An omitted argument is a label activation. Explicit false always
    // focuses without toggling, including first-invalid form navigation.
    if (select === undefined && typeof input.activate === 'function') input.activate()
    else if (select && input.focusAndSelect) input.focusAndSelect()
    else input.focus()
  }
  return { registerFocusable, unregisterFocusable, focusFocusable }
}
