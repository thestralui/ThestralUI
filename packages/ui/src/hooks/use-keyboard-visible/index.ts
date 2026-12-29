'use client'

import React from 'react'
import { keyboardVisibility } from '../../runtime/hook-ports'
export { useKeyboardFrame } from './keyboard-frame'

/**
 * On mobile web the soft keyboard is not an event, it is a shrunken visual
 * viewport: the layout viewport stays put and `visualViewport.height` drops by
 * the height of the keyboard. Anything smaller than that is a scroll or a
 * pinch, hence the threshold.
 *
 * Desktop browsers never shrink it, so this stays false there, which is what
 * the react-native version reported on web before this file existed.
 */
const KEYBOARD_MIN_HEIGHT = 150

export function useKeyboardVisible(): boolean {
  const useVisibility = keyboardVisibility.useKeyboardVisible ?? useViewportVisibility
  return useVisibility()
}

function useViewportVisibility(): boolean {
  const [isKeyboardVisible, setKeyboardVisible] = React.useState(false)
  React.useEffect(
    () =>
      keyboardVisibility.observeViewportHeight?.((occluded) => {
        setKeyboardVisible(occluded > KEYBOARD_MIN_HEIGHT)
      }),
    []
  )
  return isKeyboardVisible
}
