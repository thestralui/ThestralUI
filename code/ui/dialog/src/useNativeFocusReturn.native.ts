import {
  createChangeEventDetails,
  getNativeCapabilities,
  useEvent,
} from '@thestralui/core'
import type { FocusScopeProps } from '@thestralui/focus-scope'
import type { ThestralUIElement } from '@thestralui/core'
import { useEffect, useRef } from 'react'
import { AccessibilityInfo, type View } from 'react-native'
import * as ReactNative from 'react-native'

export function useNativeFocusReturn(
  open: boolean | undefined,
  trigger: React.RefObject<ThestralUIElement | null>
) {
  const wasOpen = useRef(false)
  const previous = useRef<React.ComponentRef<typeof View> | null>(null)
  useEffect(() => {
    if (!wasOpen.current && open) {
      previous.current =
        'TextInput' in ReactNative
          ? ((ReactNative.TextInput?.State?.currentlyFocusedInput?.() as React.ComponentRef<
              typeof View
            >) ?? null)
          : null
    }
    if (wasOpen.current && !open) {
      const target = previous.current ?? trigger.current
      previous.current = null
      if (target) {
        const { platform, modules } = getNativeCapabilities()
        const material = platform === 'android' && modules.ThestralMaterial
        const node = target as React.ComponentRef<typeof View>
        const tag = material?.requestReaderFocus ? ReactNative.findNodeHandle(node) : null
        if (tag != null) {
          // The Material bridge moves TalkBack's cursor. Plain focus events
          // only move the Android keyboard target.
          void material.requestReaderFocus(tag).catch(() => {})
        } else {
          AccessibilityInfo?.sendAccessibilityEvent?.(node, 'focus')
        }
      }
    }
    wasOpen.current = !!open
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
    const panel = content.current
    const target = title.current ?? panel
    if (!target) return
    const event = createChangeEventDetails<'trigger-focus', Event>('trigger-focus')
    beforeFocus?.(event)
    if (!event.isCanceled)
      AccessibilityInfo?.sendAccessibilityEvent?.(
        target as React.ComponentRef<typeof View>,
        'focus'
      )
    return () => blurPanelEditor(panel)
  }, [open, title, content, beforeFocus])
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
