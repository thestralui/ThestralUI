import { useEffect, type useLayoutEffect } from 'react'

// Platform flags are also read by non-React sizing and typography helpers.
export let useIsomorphicLayoutEffect: typeof useLayoutEffect = useEffect

export function bindLayoutEffect(effect: typeof useLayoutEffect) {
  useIsomorphicLayoutEffect = effect
}
