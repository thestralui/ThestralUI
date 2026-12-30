'use client'

import { useKeyboardFrame as useFrame } from '../../runtime/hook-ports'
import type { KeyboardMetrics } from '@thestralui/contracts/environment/insets'

/** The keyboard's end frame in window coordinates, including frame changes while open. */
export function useKeyboardFrame(): KeyboardMetrics | undefined {
  return useFrame()
}

export const keyboardVisibility: {
  useKeyboardVisible(): boolean
  observeViewportHeight?: (report: (occluded: number) => void) => void | (() => void)
} = {
  useKeyboardVisible() {
    return !!useFrame(false)
  },
}
