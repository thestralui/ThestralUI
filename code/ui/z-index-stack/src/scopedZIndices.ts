import { createContext } from 'react'

type Layer = {
  ranks: Map<symbol, number>
  highest: number | undefined
}

type Registry = Record<number, Layer>

// Standalone consumers keep the shared default. Each portal root supplies its own registry.
export const ZIndicesByContext: Registry = {}
export const ZIndexRegistryContext = createContext(ZIndicesByContext)

export function registerScopedZIndex(
  registry: Registry,
  depth: number,
  onAllocate: (slot: number) => void
) {
  const layer = (registry[depth] ??= { ranks: new Map(), highest: -Infinity })
  const id = Symbol()
  const base = depth * 5000
  const ceiling = base + 5000
  // Only removing or lowering the top rank invalidates the cached maximum.
  // Appending N overlays at one depth takes N constant-time allocations.
  if (layer.highest === undefined) {
    layer.highest = -Infinity
    for (const rank of layer.ranks.values()) {
      if (rank < ceiling && rank > layer.highest) layer.highest = rank
    }
  }
  const slot = (layer.highest === -Infinity ? base : layer.highest) + 1
  onAllocate(slot)
  return {
    slot,
    update(value: number) {
      const previous = layer.ranks.get(id)
      layer.ranks.set(id, value)
      if (layer.highest === undefined) return
      if (value < ceiling && value >= layer.highest) layer.highest = value
      else if (previous === layer.highest) layer.highest = undefined
    },
    remove() {
      if (layer.ranks.get(id) === layer.highest) layer.highest = undefined
      layer.ranks.delete(id)
      if (!layer.ranks.size) delete registry[depth]
    },
  }
}
