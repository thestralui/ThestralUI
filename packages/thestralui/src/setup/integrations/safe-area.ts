/**
 * Setup react-native-safe-area-context for ThestralUI native components.
 *
 * Simply import this module at the top of your app entry point:
 *
 * @example
 * ```tsx
 * import './safe-area'
 * ```
 *
 * This automatically detects and configures react-native-safe-area-context
 * for use with ThestralUI components that need safe area awareness.
 *
 * Note: You must still wrap your app with SafeAreaProvider yourself:
 * ```tsx
 * import { SafeAreaProvider } from 'react-native-safe-area-context'
 * <SafeAreaProvider>
 *   <App />
 * </SafeAreaProvider>
 * ```
 *
 * On web, this is a no-op since CSS env(safe-area-inset-*) values work natively.
 */

import { useLayoutEffect } from 'react'
import { createSafeAreaContext } from '@thestralui/safe-area-context/index'
import { getSafeArea } from '../native/safeAreaState'

export function setupSafeArea() {
  const safeArea = getSafeArea()
  const provider = createSafeAreaContext()
  safeArea.set({ didSetup: true })

  const useTrackedSafeAreaInsets = () => {
    const { insets, frame } = provider.useInsets()

    useLayoutEffect(() => {
      safeArea.set({
        initialMetrics: {
          insets,
          frame,
        },
      })
    }, [insets, frame])

    return insets
  }

  safeArea.set({
    enabled: true,
    // Style readers can observe the nearest sheet without publishing its
    // metrics to other roots or introducing a mandatory peer dependency.
    useSafeAreaInsets: Object.assign(useTrackedSafeAreaInsets, {
      context: provider.context,
    }),
    useSafeAreaFrame: provider.useSafeAreaFrame,
    initialMetrics: provider.initialMetrics,
  })
}
