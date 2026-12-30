import type { KeyboardMetrics } from '@thestralui/contracts/environment/insets'

/** Browsers do not report native keyboard frames. */
export function useKeyboardFrame(_beforeAnimation = true): KeyboardMetrics | undefined {
  return undefined
}
