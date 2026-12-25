import { getSafeArea, type SafeAreaInsets } from '@thestralui/native'
import { use, useSyncExternalStore, type Context } from 'react'
import { Dimensions } from 'react-native'

function subscribe(update: () => void) {
  const sub = Dimensions.addEventListener('change', update)
  return () => sub.remove()
}
const noop = () => () => {}
function current() {
  const { width, height, fontScale } = Dimensions.get('window')
  return width + 'x' + height + '@' + fontScale
}
const empty = () => ''
export function useWindowStyles(enabled: boolean) {
  useSyncExternalStore(enabled ? subscribe : noop, enabled ? current : empty, empty)
}

export function useLocalInsets(enabled: boolean) {
  if (!enabled) return
  const area = getSafeArea().state
  const hook = area.enabled && area.useSafeAreaInsets
  if (hook && 'context' in hook && hook.context)
    return use(hook.context as Context<SafeAreaInsets | null>)
}
