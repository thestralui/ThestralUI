import { useComposedRefs, type ThestralUIElement } from '@thestralui/core'
import { useCallback, useState, type Ref } from 'react'

export function useProgressDirection<T>(
  direction: unknown,
  style: T,
  forwardedRef: Ref<ThestralUIElement> | undefined
) {
  const [inherited, setInherited] = useState<'ltr' | 'rtl'>('ltr')
  // A page may set dir above the app, outside a React direction provider.
  const readDirection = useCallback((node: unknown) => {
    if (!(node instanceof HTMLElement)) return
    const dir =
      getComputedStyle(node).direction || node.closest('[dir]')?.getAttribute('dir')
    setInherited(dir === 'rtl' ? 'rtl' : 'ltr')
  }, [])
  const explicit = direction === 'rtl' || direction === 'ltr'
  const trackRef = useComposedRefs(forwardedRef, explicit ? undefined : readDirection)
  return { direction: explicit ? direction : inherited, trackRef, style }
}
