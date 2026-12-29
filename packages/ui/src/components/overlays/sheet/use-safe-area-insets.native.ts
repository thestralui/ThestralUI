import { getSafeArea } from '../../../styling/ports/native-controls'
import * as React from 'react'

import type { SafeAreaInsets } from './use-safe-area-insets'

import { loadContexts } from '../../../runtime/ports/contexts'
import type { SafeAreaFrame } from '@thestralui/contracts/environment/insets'

export let SafeAreaInsetsContext = React.createContext<SafeAreaInsets | null>(null)
export let SafeAreaFrameContext = React.createContext<SafeAreaFrame | null>(null)

export function installSafeAreaContexts() {
  const contexts = loadContexts()
  if (contexts) {
    SafeAreaInsetsContext = contexts.SafeAreaInsetsContext
    SafeAreaFrameContext = contexts.SafeAreaFrameContext
  }
}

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
