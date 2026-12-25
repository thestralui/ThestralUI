import { createChangeEventDetails, useEvent } from '@thestralui/core'
import type { FocusScopeProps } from '@thestralui/focus-scope'
import { useEffect, type RefObject } from 'react'
import { AccessibilityInfo, type View } from 'react-native'

export function usePopoverFocus(
  open: boolean,
  target: unknown,
  trigger: RefObject<unknown>,
  onOpenAutoFocus: FocusScopeProps['onMountAutoFocus'],
  onCloseAutoFocus: FocusScopeProps['onUnmountAutoFocus'] | false
) {
  const beforeFocus = useEvent(onOpenAutoFocus)
  const restoreFocus = useEvent(() => {
    if (onCloseAutoFocus === false) return
    const event = createChangeEventDetails<'focus-out', Event>('focus-out')
    onCloseAutoFocus?.(event)
    if (!event.isCanceled && trigger.current)
      AccessibilityInfo?.sendAccessibilityEvent?.(
        trigger.current as React.ComponentRef<typeof View>,
        'focus'
      )
  })
  useEffect(() => {
    if (!open || !target) return
    const event = createChangeEventDetails<'trigger-focus', Event>('trigger-focus')
    beforeFocus?.(event)
    if (!event.isCanceled)
      AccessibilityInfo?.sendAccessibilityEvent?.(
        target as React.ComponentRef<typeof View>,
        'focus'
      )
    return restoreFocus
  }, [open, target, beforeFocus, restoreFocus])
}
