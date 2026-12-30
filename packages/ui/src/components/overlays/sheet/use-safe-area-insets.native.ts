import { getSafeArea } from '../../../styling/ports/native-controls'
import * as React from 'react'

import type { SafeAreaInsets } from './use-safe-area-insets'

import { SafeAreaInsetsContext } from '../../../styling/ports/contexts'
export {
  SafeAreaInsetsContext,
  SafeAreaFrameContext,
} from '../../../styling/ports/contexts'

function useContextInsets(): SafeAreaInsets | null {
  return React.useContext(SafeAreaInsetsContext)
}

/**
 * live safe-area insets (notch / status bar / home indicator).
 *
 * setup-safe-area installs a context-to-store feed so every store subscriber
 * sees provider updates. Without that setup, keep the direct context read that
 * lets Sheet work independently.
 */
export function useSafeAreaInsets(): SafeAreaInsets | null {
  const safeArea = getSafeArea()
  const [useFeed] = React.useState(() => safeArea.state.useSafeAreaInsets)
  const contextInsets = (useFeed || useContextInsets)()
  const storeInsets = React.useSyncExternalStore(
    safeArea.subscribe,
    safeArea.getInsets,
    safeArea.getInsets
  )

  return useFeed ? storeInsets : contextInsets
}
