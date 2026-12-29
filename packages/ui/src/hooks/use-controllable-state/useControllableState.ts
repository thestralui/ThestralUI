import { useEvent } from '../../runtime/event'
import * as React from 'react'
import { startTransition } from '../../runtime/start-transition'
import type { ThestralUIChangeEventDetails } from '../../styling/eventDetails'

// can configure to allow most-recent-wins or prop-wins
// defaults to prop-wins

type ChangeCb<T, Details extends ThestralUIChangeEventDetails> = (
  next: T,
  details?: Details
) => void

export type ControllableStateSetter<
  T,
  Details extends ThestralUIChangeEventDetails = ThestralUIChangeEventDetails,
> = {
  (next: React.SetStateAction<T>): void
  (next: React.SetStateAction<T>, details: Details): void
}

const emptyCallbackFn = (callback: () => void) => callback()

export function useControllableState<
  T,
  Details extends ThestralUIChangeEventDetails = ThestralUIChangeEventDetails,
>({
  prop,
  defaultProp,
  onChange,
  strategy = 'prop-wins',
  preventUpdate,
  notifyOnEdit,
  transition,
}: {
  prop?: T | undefined
  defaultProp: T
  onChange?: ChangeCb<T, Details>
  strategy?: 'prop-wins' | 'most-recent-wins'
  preventUpdate?: boolean
  /** Notify during an accepted edit even when this commit removes the control. */
  notifyOnEdit?: boolean
  transition?: boolean
}): [T, ControllableStateSetter<T, Details>] {
  const [state, setState] = React.useState(prop ?? defaultProp)
  const previous = React.useRef<any>(state)
  const lastProp = React.useRef<T>(undefined)
  const wasControlled = React.useRef(prop !== undefined)
  const propWins = strategy === 'prop-wins' && prop !== undefined
  const value = propWins ? prop : state
  const onChangeCb = useEvent(onChange || idFn)

  const transitionFn = transition ? startTransition : emptyCallbackFn

  // a layout effect, so a most-recent-wins owner shows a new prop in the same frame
  // instead of painting the old value once (a passive effect runs after paint)
  React.useLayoutEffect(() => {
    if (process.env.NODE_ENV !== 'production' && strategy === 'prop-wins') {
      const isControlled = prop !== undefined
      if (wasControlled.current !== isControlled) {
        console.warn(
          `A ThestralUI component changed from ${isControlled ? 'uncontrolled to controlled' : 'controlled to uncontrolled'}. Keep its state ownership consistent for its lifetime.`
        )
        wasControlled.current = isControlled
      }
    }
    // Changing strategy or transition must not overwrite a more recent local edit.
    if (Object.is(lastProp.current, prop)) return
    lastProp.current = prop
    if (prop === undefined) return
    previous.current = prop
    transitionFn(() => {
      setState(prop)
    })
  }, [prop, strategy, transitionFn])

  React.useEffect(() => {
    if (propWins) return
    if (state !== previous.current) {
      previous.current = state
      onChangeCb(state)
    }
  }, [onChangeCb, state, propWins])

  const setter = useEvent((next, details?: Details) => {
    if (preventUpdate || details?.isCanceled) return

    if (details || propWins || notifyOnEdit) {
      next = typeof next === 'function' ? next(previous.current) : next
      if (!details && !propWins && Object.is(next, previous.current)) return
      if (details) {
        onChangeCb(next, details)
        if (details.isCanceled) return
      } else {
        onChangeCb(next)
      }
      if (propWins) return
      previous.current = next
    }

    transitionFn(() => setState(next))
  })

  return [value as T, setter as ControllableStateSetter<T, Details>]
}

const idFn = () => {}
