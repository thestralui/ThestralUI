import { documentDirection, elementDirection } from '../../../runtime/ports/direction'
import { useComposedRefs } from '../../../runtime/refs'
import { type ThestralUIElement } from '../../../styling/types/types'
import { useCallback, useState, type Ref } from 'react'

export function useProgressDirection<T>(
  direction: unknown,
  style: T,
  forwardedRef: Ref<ThestralUIElement> | undefined
) {
  // Seed the animation on the correct side before the track ref is attached.
  // The computed direction below still wins for a closer ancestor.
  const [inherited, setInherited] = useState(() => documentDirection())
  const readDirection = useCallback((node: unknown) => {
    const direction = elementDirection(node)
    if (direction) setInherited(direction)
  }, [])
  const explicit = direction === 'rtl' || direction === 'ltr'
  const trackRef = useComposedRefs(forwardedRef, explicit ? undefined : readDirection)
  return { direction: explicit ? direction : inherited, trackRef, style }
}
