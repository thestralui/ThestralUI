import { useSyncExternalStore } from 'react'
import { getSafeArea } from '@thestralui/native'

function getHook() {
  const { didSetup, enabled, useSafeAreaInsets } = getSafeArea().state
  return didSetup && enabled ? useSafeAreaInsets : null
}

export function SafeAreaTracker() {
  const area = getSafeArea()
  const hook = useSyncExternalStore(
    area.subscribeSetup ?? area.subscribe,
    getHook,
    getHook
  )
  return hook ? <TrackInsets useInsets={hook} /> : null
}

function TrackInsets({ useInsets }: { useInsets: () => unknown }) {
  useInsets()
  return null
}
