import {
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { ZIndexHardcodedContext, ZIndexStackContext } from './context'
import type { StackZIndexProp } from './types'

import {
  newOrder,
  ZIndexBranchContext,
  ZIndexRegistryContext,
  registerScopedZIndex,
} from './scopedZIndices'

// old stacking style
const CurrentPortalZIndices: Record<string, number> = {}

type StackingProps = Parameters<typeof useStackedZIndex>[0]

function useGlobalZIndex(props: StackingProps) {
  const { stackZIndex, zIndex: zIndexProp } = props
  const id = useId()

  const zIndex = useMemo(() => {
    if (stackZIndex && stackZIndex !== 'global' && zIndexProp === undefined) {
      const highest = Object.values(CurrentPortalZIndices).reduce(
        (acc, cur) => Math.max(acc, cur),
        0
      )
      return Math.max(stackZIndex === true ? 1 : stackZIndex, highest + 1)
    }
    return zIndexProp ?? 1000
  }, [stackZIndex, zIndexProp])

  useEffect(() => {
    if (typeof stackZIndex === 'number') {
      CurrentPortalZIndices[id] = stackZIndex
      return () => {
        delete CurrentPortalZIndices[id]
      }
    }
  }, [stackZIndex, id])

  return zIndex
}

function useScopedZIndex(props: StackingProps) {
  const { stackZIndex, zIndex: zIndexProp } = props
  const registry = useContext(ZIndexRegistryContext)
  const depth = useContext(ZIndexStackContext)
  const branch = useContext(ZIndexBranchContext)
  const path = stackZIndex === 'global' ? undefined : branch?.path
  const rootDepth = stackZIndex === 'global' ? 0 : (branch?.depth ?? depth)
  const [order] = useState(() => ({ initial: newOrder() as number | undefined }))
  const hardcoded = useContext(ZIndexHardcodedContext)
  // A pin establishes the start of a branch, not a fixed value shared by
  // every descendant. All automatic children of a pin compete for slots.
  const layer = hardcoded === undefined ? rootDepth : `pin:${hardcoded}`
  const base = hardcoded ?? rootDepth * 5000
  const enabled = !!stackZIndex
  const offset = typeof stackZIndex === 'number' ? stackZIndex : 0
  const fixed = zIndexProp

  // Server and hydrating renders must agree before consulting live registrations.
  const [slot, setSlot] = useState(base + 1)
  const registration = useRef<ReturnType<typeof registerScopedZIndex> | null>(null)

  useLayoutEffect(() => {
    if (!enabled) return
    const position = [...(path ?? []), order.initial ?? newOrder()]
    const entry = registerScopedZIndex(registry, layer, base, position, setSlot)
    registration.current = entry
    return () => {
      order.initial = undefined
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

  return enabled ? (fixed ?? slot + offset) : (zIndexProp ?? 1)
}

export const useStackedZIndex: (props: {
  zIndex?: number
  stackZIndex?: StackZIndexProp
}) => number = process.env.THESTRALUI_STACK_Z_INDEX_GLOBAL
  ? useGlobalZIndex
  : useScopedZIndex
