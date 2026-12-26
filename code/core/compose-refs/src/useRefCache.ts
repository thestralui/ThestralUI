'use client'

import * as React from 'react'
import { composeRefs } from './compose-refs'
import type { PossibleRef } from './refTypes'

function useRefCache<RefValue, Callback>(
  refs: RefValue[],
  compose: (...refs: RefValue[]) => Callback
): Callback {
  // A variable number of refs can participate. Reuse the last committed
  // callback when every ref is identical so React keeps the node attached.
  const [cache] = React.useState(() => {
    let current: { refs: RefValue[]; callback: Callback } | undefined
    return {
      lookup(next: RefValue[]) {
        const last = current
        return last &&
          last.refs.length === next.length &&
          next.every((ref, i) => Object.is(ref, last.refs[i]))
          ? last.callback
          : compose(...next)
      },
      commit(entry: NonNullable<typeof current>) {
        current = entry
      },
    }
  })
  const callback = cache.lookup(refs)
  React.useInsertionEffect(() => {
    cache.commit({ refs, callback })
  })
  return callback
}

/**
 * A custom hook that composes multiple refs
 * Accepts callback refs and RefObject(s)
 */
export function useComposedRefs<T>(...refs: PossibleRef<T>[]) {
  return useRefCache(refs, composeRefs<T>)
}
