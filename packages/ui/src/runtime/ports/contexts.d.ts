import type { Context } from 'react'
import type {
  SafeAreaFrame,
  SafeAreaInsets,
} from '../../../../contracts/src/environment/insets'

export function loadContexts():
  | {
      SafeAreaInsetsContext: Context<SafeAreaInsets | null>
      SafeAreaFrameContext: Context<SafeAreaFrame | null>
    }
  | undefined
