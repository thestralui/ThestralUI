import * as ReactNative from '../../../styling/ports/native-host'
import { createChangeEventDetails } from '../../../styling/eventDetails'
import { useEvent } from '../../../runtime/event'
import type { FocusScopeProps } from '../../../behaviors/focus/scope/types'
import { useEffect, type RefObject } from 'react'
import { AccessibilityInfo, type View } from '../../../styling/ports/native-host'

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
    return () => {
      blurPanelEditor(target)
      restoreFocus()
    }
  }, [open, target, beforeFocus, restoreFocus])
}

// A retained panel can be hidden without detaching its native editor.
// Only release focus when the current editor still belongs to this panel.
function blurPanelEditor(panel: unknown) {
  if (!panel || !('TextInput' in ReactNative)) return
  const editor = ReactNative.TextInput?.State?.currentlyFocusedInput?.()
  let node: unknown = editor
  while (node && typeof node === 'object') {
    if (node === panel) {
      editor?.blur()
      return
    }
    node = 'parentElement' in node ? node.parentElement : null
  }
}
