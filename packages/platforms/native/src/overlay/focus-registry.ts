import type { Focusable } from '@thestralui/contracts/overlay/focus'

// Unqualified imperative calls can use an ID only when it identifies a
// single control. A label in a window looks in that window first.
export function createFocusRegistry() {
  type Owner = object | undefined
  const inputs = new Map<string, Map<Owner, Set<Focusable>>>()

  function registry(owner?: object) {
    function unregisterFocusable(id: string) {
      const hosts = inputs.get(id)
      if (!hosts) return
      hosts.delete(owner)
      if (!hosts.size) inputs.delete(id)
    }

    function registerFocusable(id: string, input: Focusable) {
      const hosts = inputs.get(id) ?? new Map<Owner, Set<Focusable>>()
      const entries = hosts.get(owner) ?? new Set<Focusable>()
      if (process.env.NODE_ENV === 'development' && entries.size) {
        console.warn(`Warning, duplicate ID for input: ${id}`)
      }
      entries.add(input)
      hosts.set(owner, entries)
      inputs.set(id, hosts)
      return () => {
        entries.delete(input)
        if (!entries.size && inputs.get(id)?.get(owner) === entries)
          unregisterFocusable(id)
      }
    }

    function focusFocusable(id: string, select?: boolean) {
      const hosts = inputs.get(id)
      const entries = owner
        ? (hosts?.get(owner) ?? hosts?.get(undefined))
        : hosts?.size === 1
          ? hosts.values().next().value
          : undefined
      const input = entries?.size === 1 ? entries.values().next().value : undefined
      if (!input) {
        if (process.env.NODE_ENV === 'development')
          console.warn('No input found for id', id)
        return
      }
      if (input.disabled) return
      // Labels activate. First-invalid navigation explicitly passes false.
      if (select === undefined && input.activate) input.activate()
      else if (select && input.focusAndSelect) input.focusAndSelect()
      else input.focus()
    }
    function dispose() {
      for (const id of inputs.keys()) unregisterFocusable(id)
    }
    return { registerFocusable, unregisterFocusable, focusFocusable, dispose }
  }

  return { ...registry(), createHost: () => registry({}) }
}
