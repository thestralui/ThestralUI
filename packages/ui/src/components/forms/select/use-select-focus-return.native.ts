import { useEffect, useRef } from 'react'
import { requestReaderFocus } from '../../../behaviors/accessibility/readerFocus.native'
import type { ThestralUIElement } from '../../../styling/types/types'
export function useSelectFocusReturn(open: boolean) {
  const trigger = useRef<ThestralUIElement>(null)
  const wasOpen = useRef(open)
  useEffect(() => {
    if (wasOpen.current && !open) requestReaderFocus(trigger.current)
    wasOpen.current = open
  }, [open])
  return trigger
}
