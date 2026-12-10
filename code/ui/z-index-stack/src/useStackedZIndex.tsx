import { useContext, useEffect, useId, useMemo } from 'react'
import { ZIndexHardcodedContext, ZIndexStackContext } from './context'
import type { StackZIndexProp } from './types'

import { ZIndicesByContext, registerScopedZIndex } from './scopedZIndices'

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
  const id = useId()
  const stackingContextLevel = useContext(ZIndexStackContext)
  const stackLayer = stackZIndex === 'global' ? 0 : stackingContextLevel
  const hardcoded = useContext(ZIndexHardcodedContext)

  const zIndex = useMemo(() => {
    if (typeof zIndexProp === 'number') {
      return zIndexProp
    }

    if (stackZIndex) {
      if (hardcoded) {
        return hardcoded + 1
      }

      const baseForLayer = stackLayer * 5000
      let highest: number | undefined
      for (const value of ZIndicesByContext[stackLayer]?.values() ?? []) {
        if (value < baseForLayer + 5000 && (highest === undefined || value > highest)) {
          highest = value
        }
      }
      return (
        (highest ?? baseForLayer) +
        1 +
        (typeof stackZIndex === 'number' ? stackZIndex : 0)
      )
    }

    return 1
  }, [stackLayer, zIndexProp, stackZIndex, hardcoded])

  useEffect(() => {
    if (stackZIndex) {
      return registerScopedZIndex(stackLayer, id, zIndex)
    }
  }, [id, stackLayer, stackZIndex, zIndex])

  return zIndex
}

export const useStackedZIndex: (props: {
  zIndex?: number
  stackZIndex?: StackZIndexProp
}) => number = process.env.THESTRALUI_STACK_Z_INDEX_GLOBAL
  ? useGlobalZIndex
  : useScopedZIndex
