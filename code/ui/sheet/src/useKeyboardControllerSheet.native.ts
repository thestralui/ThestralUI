/**
 * native implementation of keyboard controller sheet hook.
 *
 * simplified to just track keyboard state (height, visibility).
 * position animation is handled by SheetImplementationCustom via
 * keyboard-adjusted positions, matching the react-native-actions-sheet pattern.
 *
 * uses React Native keyboard events for state. The optional keyboard-controller
 * integration is only used for imperative dismissal.
 */

import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Keyboard, Platform } from 'react-native'
import type {
  KeyboardControllerSheetOptions,
  KeyboardControllerSheetResult,
} from './types'

// lazy import state accessors
let isKeyboardControllerEnabled: () => boolean = () => false
let getKeyboardControllerState: () => any = () => ({})

try {
  const nativeModule = require('@thestralui/native')
  isKeyboardControllerEnabled = nativeModule.isKeyboardControllerEnabled
  getKeyboardControllerState = nativeModule.getKeyboardControllerState
} catch {
  // @thestralui/native not available
}

function observeKeyboard(
  enabled: boolean,
  show: (height: number) => void,
  hide: () => void
) {
  const height = enabled ? Keyboard.metrics()?.height : 0
  if (height) show(height)
  else hide()
  if (!enabled) return

  const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
  const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'
  const showListener = Keyboard.addListener(showEvent, (event) =>
    show(event.endCoordinates.height)
  )
  const hideListener = Keyboard.addListener(hideEvent, hide)
  return () => {
    showListener.remove()
    hideListener.remove()
  }
}

export function useKeyboardControllerSheet(
  options: KeyboardControllerSheetOptions
): KeyboardControllerSheetResult {
  const { enabled } = options

  const [keyboardHeight, setKeyboardHeight] = useState(0)
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false)
  const keyboardControllerEnabled = isKeyboardControllerEnabled()

  // action-sheet pattern: pause keyboard hide events during drag
  // when true, keyboard hide events are ignored so isKeyboardVisible stays true
  // and activePositions don't revert mid-gesture
  const pauseKeyboardHandler = useRef(false)
  // tracks if a keyboard hide event was suppressed while paused
  const pendingHide = useRef(false)

  // dismiss keyboard helper
  const dismissKeyboard = useCallback(() => {
    Keyboard.dismiss()
    if (keyboardControllerEnabled) {
      try {
        const { KeyboardController } = getKeyboardControllerState()
        KeyboardController?.dismiss?.()
      } catch {
        // ignore errors from keyboard-controller
      }
    }
  }, [keyboardControllerEnabled])

  // flush any keyboard hide that was suppressed during drag.
  // called when drag ends to reconcile actual keyboard state.
  const flushPendingHide = useCallback(() => {
    if (pendingHide.current) {
      pendingHide.current = false
      setIsKeyboardVisible(false)
      setKeyboardHeight(0)
    }
  }, [])

  // module availability does not prove that KeyboardProvider is mounted. Its
  // event emitter is silent without the provider, while React Native's keyboard
  // notifications are available in both configurations.
  useLayoutEffect(() => {
    // Keyboard events can arrive while an Activity has detached its listeners.
    const unsubscribe = observeKeyboard(
      enabled,
      (height) => {
        pendingHide.current = false
        setKeyboardHeight(height)
        setIsKeyboardVisible(true)
      },
      () => {
        if (pauseKeyboardHandler.current) {
          pendingHide.current = true
          return
        }
        setIsKeyboardVisible(false)
        setKeyboardHeight(0)
      }
    )
    return () => {
      pendingHide.current = false
      pauseKeyboardHandler.current = false
      unsubscribe?.()
    }
  }, [enabled])

  return {
    keyboardControllerEnabled,
    keyboardHeight,
    isKeyboardVisible,
    dismissKeyboard,
    pauseKeyboardHandler,
    flushPendingHide,
  }
}
