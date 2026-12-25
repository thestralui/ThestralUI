import { useDirection } from '@thestralui/use-direction'
import { type ThestralUIElement, useComposedRefs } from '@thestralui/web'
import { type Ref, useCallback, useState } from 'react'

type Direction = 'ltr' | 'rtl'

export function useMenuBarDirection(
  localDir: Direction | undefined,
  forwardedRef?: Ref<ThestralUIElement>
) {
  const dir = useDirection(localDir, null)
  // Leave dir unset for CSS inheritance. Keyboard navigation also needs the
  // direction of the nearest HTML ancestor when no provider supplies it.
  const [inherited, setInherited] = useState<Direction>('ltr')
  const readDirection = useCallback((node: unknown) => {
    if (node instanceof HTMLElement) {
      setInherited(getComputedStyle(node).direction === 'rtl' ? 'rtl' : 'ltr')
    }
  }, [])
  const ref = useComposedRefs(forwardedRef, dir ? undefined : readDirection)
  return { dir: dir ?? inherited, frameProps: { dir, ref } }
}
