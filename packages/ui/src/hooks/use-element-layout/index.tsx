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

type LayoutHooks = {
  LayoutMeasurementController(props: { disable: boolean; children: ReactNode }): ReactNode
  useElementLayout(
    ref: RefObject<{ host?: unknown }>,
    onLayout?: ((event: LayoutEvent) => void) | null
  ): void
}

export function createLayoutHooks(
  useIsomorphicLayoutEffect: typeof useLayoutEffect,
  observer: LayoutObserver
): LayoutHooks {
  const DisableLayoutContextKey = createContext<string>('')

  const LayoutMeasurementController = ({
    disable,
    children,
  }: {
    disable: boolean
    children: ReactNode
  }): ReactNode => {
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

  function useElementLayout(
    ref: RefObject<{ host?: unknown }>,
    onLayout?: ((e: LayoutEvent) => void) | null
  ): void {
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
      if (!release) {
        active.current = null
        return
      }
      return () => {
        active.current = null
        release()
      }
    }, [ref, !!onLayout])
  }

  return { LayoutMeasurementController, useElementLayout }
}
