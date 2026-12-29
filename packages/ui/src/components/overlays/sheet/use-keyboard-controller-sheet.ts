/**
 * Web implementation of the keyboard controller sheet hook.
 *
 * Mobile browsers don't expose a keyboard API, but they do resize the
 * VisualViewport when the soft keyboard opens. We use the viewport shrink
 * (`clientHeight - visualViewport.height`) to detect the keyboard, then feed the
 * bottom layout inset (`clientHeight - (offsetTop + height)`) into
 * SheetImplementationCustom. The bottom inset accounts for iOS Safari panning
 * the visual viewport during focus, so the sheet doesn't over-lift.
 *
 * Without this, a bottom sheet on mobile web stays pinned behind the keyboard:
 * react-native-web's Dimensions tracks the (shrinking) VisualViewport, so any
 * content sized off window dimensions collapses while the sheet's bottom stays
 * occluded. See SheetImplementationCustom's activePositions / keyboardOccludedHeight.
 */

import { useCallback, useRef, useState } from 'react'
import { isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import type {
  KeyboardControllerSheetOptions,
  KeyboardControllerSheetResult,
} from './sheet.types'
import {
  getWebKeyboardResizeHeight,
  getWebVisualViewportOffsetTop,
  dismissEditable,
  observeSheetKeyboard,
  MIN_KEYBOARD_HEIGHT,
} from '../../../styling/ports/sheet-viewport'

export function useKeyboardControllerSheet(
  options: KeyboardControllerSheetOptions
): KeyboardControllerSheetResult {
  const { enabled } = options

  const [keyboardHeight, setKeyboardHeight] = useState(0)
  const [viewportOffsetTop, setViewportOffsetTop] = useState(0)
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false)

  // action-sheet pattern: pause keyboard hide events during drag so the sheet
  // position doesn't revert mid-gesture when a TextInput blurs.
  const pauseKeyboardHandler = useRef(false)
  const pendingHide = useRef(false)
  // live mirror of isKeyboardVisible so the listener can read it without
  // re-subscribing on every toggle.
  const isVisibleRef = useRef(false)
  useIsomorphicLayoutEffect(() => {
    isVisibleRef.current = isKeyboardVisible
  }, [isKeyboardVisible])

  const dismissKeyboard = useCallback(dismissEditable, [])

  const flushPendingHide = useCallback(() => {
    if (pendingHide.current) {
      pendingHide.current = false
      setIsKeyboardVisible(false)
      setKeyboardHeight(0)
    }
  }, [])

  useIsomorphicLayoutEffect(() => {
    if (!isWeb || !enabled) return
    return observeSheetKeyboard((editableFocused) => {
      const resizeHeight = getWebKeyboardResizeHeight()
      const offsetTop = getWebVisualViewportOffsetTop()
      const height = Math.max(0, resizeHeight - offsetTop)
      const tall = resizeHeight >= MIN_KEYBOARD_HEIGHT
      // require an editable element focused to *show* — this rules out URL-bar
      // collapse and other viewport changes that aren't a keyboard. but stay
      // visible while the viewport remains shrunk even if focus momentarily
      // moves to a non-editable element (e.g. tapping between two inputs fires
      // focusout→focusin), so the sheet doesn't flicker mid-transition.
      const visible = tall && (editableFocused || isVisibleRef.current)

      if (!visible) {
        // suppress hide during an active drag so positions stay frozen; the
        // drag-end flush reconciles the real state.
        if (pauseKeyboardHandler.current && isVisibleRef.current) {
          pendingHide.current = true
          return
        }
        setIsKeyboardVisible(false)
        setKeyboardHeight(0)
        return
      }

      pendingHide.current = false
      setViewportOffsetTop(offsetTop)
      setIsKeyboardVisible(true)
      setKeyboardHeight((prev) => (prev === height ? prev : height))
    })
  }, [enabled])

  return {
    keyboardControllerEnabled: false,
    keyboardHeight,
    viewportOffsetTop,
    isKeyboardVisible,
    dismissKeyboard,
    pauseKeyboardHandler,
    flushPendingHide,
  }
}
