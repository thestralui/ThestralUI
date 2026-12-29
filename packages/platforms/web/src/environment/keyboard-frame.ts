import type { KeyboardMetrics } from '../../../../contracts/src/environment/insets'

/** Browsers do not report native keyboard frames. */
export function useKeyboardFrame(_beforeAnimation = true): KeyboardMetrics | undefined {
  return undefined
}
