import type { Context } from 'react'
import type {
  SafeAreaFrame,
  SafeAreaInsets,
} from '../../../../contracts/src/environment/insets'

// Metro treats a require inside try as optional. The barrel also loads Sheet
// for consumers that have no safe-area peer installed.
export function loadContexts() {
  try {
    return require('react-native-safe-area-context') as {
      SafeAreaInsetsContext: Context<SafeAreaInsets | null>
      SafeAreaFrameContext: Context<SafeAreaFrame | null>
    }
  } catch {
    return undefined
  }
}
