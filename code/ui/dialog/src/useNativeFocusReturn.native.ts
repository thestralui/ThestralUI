import { createChangeEventDetails, useEvent } from '@thestralui/core'
import type { FocusScopeProps } from '@thestralui/focus-scope'
import type { ThestralUIElement } from '@thestralui/core'
import { useEffect, useRef } from 'react'
import { AccessibilityInfo, type View } from 'react-native'

export function useNativeFocusReturn(
  open: boolean | undefined,
  trigger: React.RefObject<ThestralUIElement | null>
) {
  const wasOpen = useRef(open)
  useEffect(() => {
    if (wasOpen.current && !open && trigger.current) {
      AccessibilityInfo?.sendAccessibilityEvent?.(
        trigger.current as React.ComponentRef<typeof View>,
        'focus'
      )
    }
    wasOpen.current = open
  }, [open, trigger])
}

export function useNativeFocusEnter(
  open: boolean,
  title: React.RefObject<ThestralUIElement | null>,
  content: React.RefObject<ThestralUIElement | null>,
  onOpenAutoFocus?: FocusScopeProps['onMountAutoFocus']
) {
  const beforeFocus = useEvent(onOpenAutoFocus)
  useEffect(() => {
    if (!open) return
    // The title is a separate accessible element. Grouping the entire
    // dialog to name it would make the actions unreachable in VoiceOver.
    const target = title.current ?? content.current
    if (!target) return
    const event = createChangeEventDetails<'trigger-focus', Event>('trigger-focus')
    beforeFocus?.(event)
    if (!event.isCanceled)
      AccessibilityInfo?.sendAccessibilityEvent?.(
        target as React.ComponentRef<typeof View>,
        'focus'
      )
  }, [open, title, content, beforeFocus])
}
