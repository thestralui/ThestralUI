import { ThestralUIProvider as renderer } from '../../../runtime/ports/component-host'
import { createChangeEventDetails } from '../../../styling/eventDetails'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { useEvent } from '../../../runtime/event'
import type { FocusScopeProps } from '../../../behaviors/focus/scope/types'
import type { ThestralUIElement } from '../../../styling/types/types'
import { useEffect, useLayoutEffect, useReducer, useRef } from 'react'
import { AccessibilityInfo, type View } from '../../../styling/ports/native-host'
import * as ReactNative from '../../../styling/ports/native-host'

// The portal can unmount Content before the last exiting part releases focus.
// Keep the latest handler for this opening until the dialog root consumes it.
const closeHandlers = new WeakMap<
  React.RefObject<ThestralUIElement | null>,
  NonNullable<FocusScopeProps['onUnmountAutoFocus']>
>()

export function useNativeCloseAutoFocus(
  open: boolean | undefined,
  trigger: React.RefObject<ThestralUIElement | null>,
  handler: FocusScopeProps['onUnmountAutoFocus']
) {
  useLayoutEffect(() => {
    if (!open) return
    if (handler) closeHandlers.set(trigger, handler)
    else closeHandlers.delete(trigger)
  }, [open, trigger, handler])
}

export function useNativeFocusReturn(
  open: boolean | undefined,
  trigger: React.RefObject<ThestralUIElement | null>
) {
  const wasOpen = useRef(false)
  // A mounted trigger need not have opened the dialog. Associate a press
  // with its commit so a refused request cannot claim a later opening.
  const [request, requestTriggerFocus] = useReducer((n: number) => n + 1, 0)
  const previousRequest = useRef(request)
  const previous = useRef<React.ComponentRef<typeof View> | null>(null)
  useEffect(() => {
    const triggerRequested = request !== previousRequest.current
    previousRequest.current = request
    if (!wasOpen.current && open) {
      previous.current =
        !triggerRequested && 'TextInput' in ReactNative
          ? ((ReactNative.TextInput?.State?.currentlyFocusedInput?.() as React.ComponentRef<
              typeof View
            >) ?? null)
          : null
    }
    const closing = wasOpen.current && !open
    wasOpen.current = !!open
    if (closing) {
      const editor = previous.current
      previous.current = null
      const onCloseAutoFocus = closeHandlers.get(trigger)
      if (onCloseAutoFocus) {
        closeHandlers.delete(trigger)
        const event = createChangeEventDetails<'focus-out', Event>('focus-out')
        onCloseAutoFocus(event)
        if (event.isCanceled) return
      }
      const connected =
        editor && (!('isConnected' in editor) || editor.isConnected !== false)
      const target = connected ? editor : trigger.current
      if (connected) editor.focus?.()
      if (target) {
        const { platform, modules } = getNativeCapabilities()
        const material = platform === 'android' ? modules.ThestralMaterial : undefined
        const node = target as React.ComponentRef<typeof View>
        const tag = material?.requestReaderFocus ? ReactNative.findNodeHandle(node) : null
        if (tag != null && material?.requestReaderFocus) {
          // The Material bridge moves TalkBack's cursor. Plain focus events
          // only move the Android keyboard target.
          void material.requestReaderFocus(tag).catch(() => {})
        } else if (platform === 'ios' && !connected && 'isConnected' in node) {
          // Fabric can restore focus before VoiceOver sees the trigger collapse.
          // Wait for that commit to reach UIKit and recheck the opening's owner.
          const frame = renderer.requestFrame(() => {
            if (trigger.current === target && node.isConnected) {
              AccessibilityInfo?.sendAccessibilityEvent?.(node, 'focus')
            }
          })
          return () => renderer.cancelFrame(frame)
        } else {
          AccessibilityInfo?.sendAccessibilityEvent?.(node, 'focus')
        }
      }
    }
  }, [open, trigger, request])
  return requestTriggerFocus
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
