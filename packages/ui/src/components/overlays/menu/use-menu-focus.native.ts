import { useEvent } from '../../../runtime/event'
import { useEffect, type RefObject } from 'react'
import { AccessibilityInfo, type View } from '../../../styling/ports/native-host'

function focus(target: unknown) {
  if (target)
    AccessibilityInfo?.sendAccessibilityEvent?.(
      target as React.ComponentRef<typeof View>,
      'focus'
    )
}

export function useMenuFocus(
  open: boolean,
  items: () => Array<{ disabled: boolean; ref: RefObject<unknown> }>,
  anchor?: RefObject<unknown>
) {
  const restoreFocus = useEvent(() => {
    const reference = anchor?.current
    // A context menu is positioned by a virtual point. Only its actual
    // triggering element can receive an accessibility focus event.
    const target =
      reference && typeof reference === 'object' && 'nativeTrigger' in reference
        ? (reference.nativeTrigger as RefObject<unknown>).current
        : reference
    focus(target)
  })
  useEffect(() => {
    if (!open) return
    focus(items().find((item) => !item.disabled && item.ref.current)?.ref.current)
    return restoreFocus
  }, [open, items, restoreFocus])
}
