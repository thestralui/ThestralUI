import { createContext, useLayoutEffect, useState } from 'react'

// Effects mount children before parents. Only use the render order to sort
// committed registrations. A discarded render cannot reserve a live slot.
let nextOrder = 0
type Order = { original: number; active?: number }
let reconnectOrder: number | undefined

function finishReconnect() {
  reconnectOrder = undefined
}

export function useLayerOrder() {
  const [order] = useState<Order>(() => ({ original: ++nextOrder, active: nextOrder }))
  useLayoutEffect(
    () => () => {
      order.active = undefined
    },
    [order]
  )
  return order
}

// Activity reconnects layout effects in child-first order. Give a restored
// subtree a fresh opening position and retain the original parent-before-
// child order within that position. Later additions reuse their branch mark.
export function getLayerPath(orders: Order[]) {
  const path: number[] = []
  for (const order of orders) {
    if (order.active === undefined) {
      if (reconnectOrder === undefined) {
        reconnectOrder = ++nextOrder
        queueMicrotask(finishReconnect)
      }
      order.active = reconnectOrder
    }
    path.push(order.active, order.original)
  }
  return path
}

type Branch = { depth: number; path: Order[] }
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
