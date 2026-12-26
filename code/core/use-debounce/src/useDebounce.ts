'use client'

import * as React from 'react'
import { debounce } from './debounce'

type DebounceSettings = {
  leading?: boolean
}

const defaultOpts = { leading: false }

// Keep the last committed callback for a caller-defined, variable length key list.
// An interrupted render must not replace the timer that unmount will cancel.
function createDebounceSlot<T extends { cancel: () => void }>() {
  let previous: { keys: unknown[]; callback: T } | undefined
  return {
    get(keys: unknown[]) {
      const snapshot = previous
      if (
        snapshot &&
        snapshot.keys.length === keys.length &&
        keys.every((key, index) => Object.is(snapshot.keys[index], key))
      ) {
        return snapshot.callback
      }
    },
    commit(keys: unknown[], callback: T) {
      previous = { keys, callback }
    },
    cancel() {
      previous?.callback.cancel()
    },
  }
}

export function useDebounce<
  A extends (...args: any) => any | undefined | null,
  DebouncedFn extends A & {
    cancel: () => void
  },
>(
  fn: A,
  wait: number,
  options: DebounceSettings = defaultOpts,
  mountArgs: any[] = [fn]
): DebouncedFn {
  // Callers choose when to capture a new callback, independently of fn and wait.
  const keys = [options.leading, ...mountArgs]
  const [slot] = React.useState(createDebounceSlot<DebouncedFn>)
  const callback =
    slot.get(keys) ?? (debounce(fn, wait, options.leading) as unknown as DebouncedFn)

  React.useLayoutEffect(() => {
    slot.commit(keys, callback)
  })
  React.useEffect(() => () => slot.cancel(), [slot])
  return callback
}

/**
 * Returns a value once it stops changing after "amt" time.
 * Note: you may need to memo or this will keep re-rendering
 */
export function useDebounceValue<A>(val: A, amt = 0): A {
  const [state, setState] = React.useState(val)
  // A delay change applies to the next value without restarting a pending timer.
  const delay = React.useRef(amt)
  React.useEffect(() => {
    delay.current = amt
  }, [amt])

  React.useEffect(() => {
    const tm = setTimeout(() => {
      setState((prev) => {
        if (prev === val) return prev
        return val
      })
    }, delay.current)

    return () => {
      clearTimeout(tm)
    }
  }, [val])

  return state
}
