import type { KeyboardMetrics } from '../../../../contracts/src/environment/insets'
import React from 'react'
import { useKeyboardFrame as useFrame } from './keyboard-frame'

/** Browsers expose a visual viewport, but don't report a native keyboard frame. */
export function useKeyboardFrame(): KeyboardMetrics | undefined {
  return useFrame()
}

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

export const useKeyboardVisible = (): boolean => {
  const [isKeyboardVisible, setKeyboardVisible] = React.useState(false)

  React.useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return

    const root = document.documentElement
    const update = () =>
      setKeyboardVisible(root.clientHeight - viewport.height > KEYBOARD_MIN_HEIGHT)
    update()

    viewport.addEventListener('resize', update)
    return () => viewport.removeEventListener('resize', update)
  }, [])

  return isKeyboardVisible
}
