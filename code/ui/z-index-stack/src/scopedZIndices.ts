import { createContext } from 'react'

// Effects mount children before parents. Only use the render order to sort
// committed registrations. A discarded render cannot reserve a live slot.
let nextOrder = 0
export const newOrder = () => ++nextOrder

type Branch = { depth: number; path: number[] }
export const ZIndexBranchContext = createContext<Branch | null>(null)

type Entry = {
  path: number[]
  slot: number
  offset: number
  fixed?: number
  highest: number
  allocate: (slot: number) => void
}
type Registry = Record<string, Entry[]>

export const ZIndicesByContext: Registry = {}
export const ZIndexRegistryContext = createContext(ZIndicesByContext)

function before(a: number[], b: number[]) {
  for (let index = 0; index < a.length; index++) {
    if (a[index] !== b[index]) return a[index] < b[index]
  }
  return false
}

export function registerScopedZIndex(
  registry: Registry,
  key: number | string,
  base: number,
  path: number[],
  allocate: (slot: number) => void
) {
  const entries = (registry[key] ??= [])
  const entry: Entry = { path, slot: -Infinity, offset: 0, highest: -Infinity, allocate }
  // Ordinary appends need only the last entry. A branch that gains children
  // after a sibling opens inserts them below that sibling.
  let index = entries.length
  while (index && before(path, entries[index - 1].path)) index--
  entries.splice(index, 0, entry)

  function place(start: number) {
    let top = entries[start - 1]?.highest ?? base
    for (let i = start; i < entries.length; i++) {
      const current = entries[i]
      // Retain the original slot when preceding offsets decrease or an
      // earlier layer closes. Shift only layers displaced by a new rank.
      if (current.slot <= top) {
        current.slot = top + 1
        current.allocate(current.slot)
      }
      top = Math.max(top, current.fixed ?? current.slot + current.offset)
      if (top === current.highest) break
      current.highest = top
    }
  }
  place(index)

  return {
    update(offset: number, fixed?: number) {
      if (entry.offset === offset && entry.fixed === fixed) return
      entry.fixed = fixed
      entry.offset = offset
      place(entries.lastIndexOf(entry))
    },
    remove() {
      const at = entries.lastIndexOf(entry)
      entries.splice(at, 1)
      if (!entries.length) delete registry[key]
      else place(at)
    },
  }
}
