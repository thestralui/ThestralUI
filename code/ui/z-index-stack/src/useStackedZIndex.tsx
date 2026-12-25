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

import { ZIndexRegistryContext, registerScopedZIndex } from './scopedZIndices'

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
  const layer = stackZIndex === 'global' ? 0 : depth
  const hardcoded = useContext(ZIndexHardcodedContext)
  const enabled = !!stackZIndex
  const offset = typeof stackZIndex === 'number' ? stackZIndex : 0
  const fixed = zIndexProp ?? (hardcoded ? hardcoded + 1 : undefined)

  // Server and hydrating renders must agree before consulting live registrations.
  const [slot, setSlot] = useState(layer * 5000 + 1)
  const registration = useRef<ReturnType<typeof registerScopedZIndex> | null>(null)

  useLayoutEffect(() => {
    if (!enabled) return
    const entry = registerScopedZIndex(registry, layer)
    registration.current = entry
    setSlot(entry.slot)
    return () => {
      registration.current = null
      entry.remove()
    }
  }, [registry, layer, enabled])

  // Value changes retain the slot. A new lifetime, including Activity restore,
  // gets a new one after any siblings that remained visible.
  useLayoutEffect(() => {
    const entry = registration.current
    if (entry) entry.update(fixed ?? entry.slot + offset)
  }, [registry, layer, enabled, fixed, offset])

  return enabled ? (fixed ?? slot + offset) : (zIndexProp ?? 1)
}

export const useStackedZIndex: (props: {
  zIndex?: number
  stackZIndex?: StackZIndexProp
}) => number = process.env.THESTRALUI_STACK_Z_INDEX_GLOBAL
  ? useGlobalZIndex
  : useScopedZIndex
