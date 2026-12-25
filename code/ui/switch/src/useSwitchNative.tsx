import { useCallback, useState } from 'react'
import type { UseSwitchNativeProps } from './types'

/**
 * web version - no-op, native switch logic handled in .native.ts
 */
export function useSwitchNative(_props: UseSwitchNativeProps): React.ReactNode | null {
  return null
}

// A page can set direction on an ancestor without a DirectionProvider.
// Read the rendered track's inherited direction before its first layout.
export function useThumbDirection(direction: 'ltr' | 'rtl' | undefined) {
  const [inheritedRTL, setInheritedRTL] = useState(false)
  const readDirection = useCallback((node: unknown) => {
    if (node instanceof HTMLElement) {
      setInheritedRTL(getComputedStyle(node).direction === 'rtl')
    }
  }, [])
  return {
    rtl: direction ? direction === 'rtl' : inheritedRTL,
    trackRef: direction ? undefined : readDirection,
  }
}
