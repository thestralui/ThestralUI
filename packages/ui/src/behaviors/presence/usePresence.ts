import type {
  PresenceContextProps,
  PresenceRegistration,
  UsePresenceResult,
} from '../../styling/types/types'
import * as React from 'react'

import { PresenceContext } from './PresenceContext'

export function usePresence(registration?: PresenceRegistration): UsePresenceResult {
  const context = React.useContext(PresenceContext)

  // the style pass completes later in the same render, so the registration
  // decision is read in a passive effect: every component calls this hook in a
  // fixed position while only frames that animate join presence bookkeeping.
  // Keep the registration across ordinary renders, including the exit frame.
  // Each consumer has its own ticket even when several share a PresenceChild.
  const id = React.useId()
  const owner = React.useRef<{ id: string; unregister: () => void } | null>(null)
  React.useEffect(() => {
    const enabled = context && (!registration || registration.shouldRegisterPresence)
    if (owner.current && (!enabled || owner.current.id !== context?.id)) {
      owner.current.unregister()
      owner.current = null
    }
    if (context && enabled && !owner.current) {
      owner.current = { id: context.id, unregister: context.register(id) }
    }
  })
  React.useEffect(
    () => () => {
      owner.current?.unregister()
      owner.current = null
    },
    []
  )

  if (!context) return [true, null, context]

  const { isPresent, onExitComplete } = context

  const safeToRemove = () => onExitComplete?.(id)

  return !isPresent && onExitComplete
    ? [false, safeToRemove, context]
    : [true, undefined, context]
}

/**
 * Similar to `usePresence`, except `useIsPresent` simply returns whether or not the component is present.
 * There is no `safeToRemove` function.
 */
export function useIsPresent(): boolean {
  return isPresent(React.useContext(PresenceContext))
}

export function isPresent(context: PresenceContextProps | null): boolean {
  return context === null ? true : context.isPresent
}
