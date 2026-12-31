import { useLayoutEffect } from 'react'
import { createSafeAreaContext } from '@thestralui/safe-area-context/index'
import { getSafeArea } from '../native/safeAreaState'

/** Call before rendering the app and wrap the native tree in SafeAreaProvider. */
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
