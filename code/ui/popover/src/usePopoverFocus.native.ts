import { createChangeEventDetails, useEvent } from '@thestralui/core'
import type { FocusScopeProps } from '@thestralui/focus-scope'
import { useEffect, type RefObject } from 'react'
import { AccessibilityInfo, type View } from 'react-native'

export function usePopoverFocus(
  open: boolean,
  target: RefObject<unknown>,
  trigger: RefObject<unknown>,
  onOpenAutoFocus: FocusScopeProps['onMountAutoFocus'],
  restore: boolean
) {
  const beforeFocus = useEvent(onOpenAutoFocus)
  const restoreFocus = useEvent(() => {
    if (restore && trigger.current)
      AccessibilityInfo?.sendAccessibilityEvent?.(
        trigger.current as React.ComponentRef<typeof View>,
        'focus'
      )
  })
  useEffect(() => {
    if (!open) return
    const event = createChangeEventDetails<'trigger-focus', Event>('trigger-focus')
    beforeFocus?.(event)
    if (!event.isCanceled && target.current)
      AccessibilityInfo?.sendAccessibilityEvent?.(
        target.current as React.ComponentRef<typeof View>,
        'focus'
      )
    return restoreFocus
  }, [open, target, beforeFocus, restoreFocus])
}
