import { getSafeArea } from '@thestralui/native'
import * as React from 'react'

import type { SafeAreaInsets } from './useSafeAreaInsets'

type SafeAreaFrame = { x: number; y: number; width: number; height: number }

// Metro treats a require inside try as optional. The barrel also loads Sheet
// for consumers that have no safe-area peer installed.
function loadContexts() {
  try {
    return require('react-native-safe-area-context') as {
      SafeAreaInsetsContext: React.Context<SafeAreaInsets | null>
      SafeAreaFrameContext: React.Context<SafeAreaFrame | null>
    }
  } catch {
    return undefined
  }
}
const contexts = loadContexts()

export const SafeAreaInsetsContext =
  contexts?.SafeAreaInsetsContext ?? React.createContext<SafeAreaInsets | null>(null)
export const SafeAreaFrameContext =
  contexts?.SafeAreaFrameContext ?? React.createContext<SafeAreaFrame | null>(null)

const safeArea = getSafeArea()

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
  const [useFeed] = React.useState(() => safeArea.state.useSafeAreaInsets)
  const contextInsets = (useFeed || useContextInsets)()
  const storeInsets = React.useSyncExternalStore(
    safeArea.subscribe,
    safeArea.getInsets,
    safeArea.getInsets
  )

  return useFeed ? storeInsets : contextInsets
}
