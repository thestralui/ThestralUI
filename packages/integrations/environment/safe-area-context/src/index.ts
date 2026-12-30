import type { Insets, SafeAreaMetrics } from '@thestralui/contracts/environment/insets'
import type {
  SafeAreaInsetsContext,
  useSafeAreaFrame,
} from 'react-native-safe-area-context'

interface SafeAreaContext extends Insets {
  context: typeof SafeAreaInsetsContext
  initialMetrics: SafeAreaMetrics | null
  useSafeAreaFrame: typeof useSafeAreaFrame
}

export function createSafeAreaContext(): SafeAreaContext {
  const {
    initialWindowMetrics,
    SafeAreaInsetsContext,
    useSafeAreaFrame,
    useSafeAreaInsets,
  } =
    require('react-native-safe-area-context') as typeof import('react-native-safe-area-context')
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
