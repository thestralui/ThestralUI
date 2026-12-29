'use client'

import type {
  LayoutEvent,
  LayoutObserver,
} from '../../../../contracts/src/rendering/layout'
import {
  createContext,
  useContext,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
  type useLayoutEffect,
} from 'react'

const DisableLayoutContextKey = createContext('')

export function createLayoutController(
  useIsomorphicLayoutEffect: typeof useLayoutEffect,
  observer: LayoutObserver
): (props: { disable: boolean; children: ReactNode }) => ReactNode {
  return function LayoutMeasurementController({
    disable,
    children,
  }: {
    disable: boolean
    children: ReactNode
  }): ReactNode {
    const id = useId()
    useIsomorphicLayoutEffect(() => {
      if (!disable) return
      return observer.suspendLayout(id)
    }, [disable, id])

    return (
      <DisableLayoutContextKey.Provider value={id}>
        {children}
      </DisableLayoutContextKey.Provider>
    )
  }
}

type ObserveLayout = (
  ref: RefObject<{ host?: unknown }>,
  onLayout?: ((e: LayoutEvent) => void) | null
) => void

export function createUseElementLayout(
  useIsomorphicLayoutEffect: typeof useLayoutEffect,
  observer: LayoutObserver
): ObserveLayout {
  return function useElementLayout(ref, onLayout) {
    const disableKey = useContext(DisableLayoutContextKey)
    const active = useRef<Parameters<LayoutObserver['observeLayout']>[1] | null>(null)
    useIsomorphicLayoutEffect(() => {
      const owner = active.current
      if (owner && onLayout) {
        owner.onLayout = onLayout
        owner.disableKey = disableKey
      }
    })

    useIsomorphicLayoutEffect(() => {
      if (!onLayout) return
      const owner = { onLayout, disableKey }
      active.current = owner
      const release = observer.observeLayout(ref.current?.host, owner)
      return () => {
        active.current = null
        release()
      }
    }, [ref, !!onLayout])
  }
}
