import type {
  Insets,
  SafeAreaMetrics,
} from '../../../../contracts/src/environment/insets'
import {
  initialWindowMetrics,
  SafeAreaInsetsContext,
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'

interface SafeAreaContext extends Insets {
  context: typeof SafeAreaInsetsContext
  initialMetrics: SafeAreaMetrics | null
  useSafeAreaFrame: typeof useSafeAreaFrame
}

export function createSafeAreaContext(): SafeAreaContext {
  return {
    context: SafeAreaInsetsContext,
    initialMetrics: initialWindowMetrics,
    useSafeAreaFrame,
    useInsets() {
      const insets = useSafeAreaInsets()
      const frame = useSafeAreaFrame()
      return { insets, frame, keyboard: null }
    },
  }
}
