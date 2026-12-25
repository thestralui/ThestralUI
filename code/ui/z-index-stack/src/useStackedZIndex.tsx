import { useContext, useLayoutEffect, useRef, useState } from 'react'
import { ZIndexHardcodedContext, ZIndexStackContext } from './context'
import type { StackZIndexProp } from './types'

import {
  useLayerOrder,
  getLayerPath,
  ZIndexBranchContext,
  ZIndexRegistryContext,
  registerScopedZIndex,
} from './scopedZIndices'

type StackingProps = {
  zIndex?: number
  stackZIndex?: StackZIndexProp
}

// Both stacking modes reserve the final rendered rank only after commit.
const legacy = !!process.env.THESTRALUI_STACK_Z_INDEX_GLOBAL

export function useStackedZIndex(props: StackingProps) {
  const { stackZIndex, zIndex: zIndexProp } = props
  const registry = useContext(ZIndexRegistryContext)
  const depth = useContext(ZIndexStackContext)
  const branch = useContext(ZIndexBranchContext)
  const path = stackZIndex === 'global' ? undefined : branch?.path
  const rootDepth = stackZIndex === 'global' ? 0 : (branch?.depth ?? depth)
  const order = useLayerOrder()
  const inherited = useContext(ZIndexHardcodedContext)
  const hardcoded = stackZIndex === 'global' ? undefined : inherited
  // A pin establishes the start of a branch, not a fixed value shared by
  // every descendant. All automatic children of a pin compete for slots.
  const layer = legacy
    ? 'legacy'
    : hardcoded === undefined
      ? rootDepth
      : `pin:${hardcoded}`
  const base = legacy ? 0 : (hardcoded ?? rootDepth * 5000)
  const enabled = typeof stackZIndex === 'number' || !!stackZIndex
  const offset = typeof stackZIndex === 'number' ? stackZIndex : 0
  const fixed = zIndexProp

  // Server and hydrating renders must agree before consulting live registrations.
  const [slot, setSlot] = useState(base + 1)
  const registration = useRef<ReturnType<typeof registerScopedZIndex> | null>(null)

  useLayoutEffect(() => {
    if (!enabled) return
    const position = getLayerPath(legacy ? [order] : [...(path ?? []), order])
    const entry = registerScopedZIndex(registry, layer, base, position, setSlot)
    registration.current = entry
    return () => {
      order.active = undefined
      registration.current = null
      entry.remove()
    }
  }, [registry, layer, base, enabled, path, order])

  // Value changes retain the slot. A new lifetime, including Activity restore,
  // gets a new one after any siblings that remained visible.
  useLayoutEffect(() => {
    const entry = registration.current
    if (entry) entry.update(offset, fixed)
  }, [registry, layer, enabled, fixed, offset, path])

  return enabled ? (fixed ?? slot + offset) : (zIndexProp ?? (legacy ? 1000 : 1))
}
