import { use, useSyncExternalStore, type Context } from 'react'
import type { SafeAreaInsets } from '../../../../contracts/src/environment/insets'
const noop = () => () => {}
const empty = () => ''
export function bindWindowStyles(
  subscribe: (update: () => void) => () => void,
  current: () => string,
  insetsContext: () => unknown
) {
  function useWindowStyles(enabled: boolean) {
    useSyncExternalStore(enabled ? subscribe : noop, enabled ? current : empty, empty)
  }
  function useLocalInsets() {
    const context = insetsContext()
    if (context) return use(context as Context<SafeAreaInsets | null>)
  }
  return { useWindowStyles, useLocalInsets }
}
