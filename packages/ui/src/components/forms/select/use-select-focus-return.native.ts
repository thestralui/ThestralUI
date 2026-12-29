import { useEffect, useRef } from 'react'
import { AccessibilityInfo, type View } from '../../../styling/ports/native-host'
import type { ThestralUIElement } from '../../../styling/types/types'
export function useSelectFocusReturn(open: boolean) {
  const trigger = useRef<ThestralUIElement>(null)
  const wasOpen = useRef(open)
  useEffect(() => {
    if (wasOpen.current && !open && trigger.current)
      AccessibilityInfo?.sendAccessibilityEvent?.(
        trigger.current as React.ComponentRef<typeof View>,
        'focus'
      )
    wasOpen.current = open
  }, [open])
  return trigger
}
