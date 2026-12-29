import { documentDirection, elementDirection } from './direction'
import { useComposedRefs, type ThestralUIElement } from '@thestralui/core'
import { useCallback, useState, type Ref } from 'react'

export function useProgressDirection<T>(
  direction: unknown,
  style: T,
  forwardedRef: Ref<ThestralUIElement> | undefined
) {
  // Seed the animation on the correct side before the track ref is attached.
  // The computed direction below still wins for a closer ancestor.
  const [inherited, setInherited] = useState(() =>
    documentDirection(typeof document === 'undefined' ? undefined : document)
  )
  const readDirection = useCallback((node: unknown) => {
    const direction = elementDirection(node)
    if (direction) setInherited(direction)
  }, [])
  const explicit = direction === 'rtl' || direction === 'ltr'
  const trackRef = useComposedRefs(forwardedRef, explicit ? undefined : readDirection)
  return { direction: explicit ? direction : inherited, trackRef, style }
}
