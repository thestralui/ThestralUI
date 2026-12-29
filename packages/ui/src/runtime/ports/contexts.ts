import type { Context } from 'react'
import type {
  SafeAreaFrame,
  SafeAreaInsets,
} from '@thestralui/contracts/environment/insets'

export let loadContexts: () =>
  | {
      SafeAreaInsetsContext: Context<SafeAreaInsets | null>
      SafeAreaFrameContext: Context<SafeAreaFrame | null>
    }
  | undefined

export function bindContexts(host: { loadContexts: typeof loadContexts }) {
  ;({ loadContexts } = host)
}
