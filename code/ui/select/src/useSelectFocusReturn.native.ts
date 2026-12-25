import { useEffect, useRef } from 'react'
import { AccessibilityInfo, type View } from 'react-native'
import type { ThestralUIElement } from '@thestralui/core'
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
