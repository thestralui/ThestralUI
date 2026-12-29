import type { KeyboardMetrics } from '../../../../contracts/src/environment/insets'
import { useKeyboardFrame as useFrame } from './keyboard-frame'

/** Browsers expose a visual viewport, but don't report a native keyboard frame. */
export function useKeyboardFrame(): KeyboardMetrics | undefined {
  return useFrame()
}

function observeViewportHeight(report: (occluded: number) => void): void | (() => void) {
  const viewport = window.visualViewport
  if (!viewport) return
  const root = document.documentElement
  const update = () => report(root.clientHeight - viewport.height)
  update()
  viewport.addEventListener('resize', update)
  return () => viewport.removeEventListener('resize', update)
}

export const keyboardVisibility: {
  observeViewportHeight: typeof observeViewportHeight
  useKeyboardVisible?: never
} = { observeViewportHeight }
