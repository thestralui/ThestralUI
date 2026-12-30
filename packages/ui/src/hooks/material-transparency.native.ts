import { useSyncExternalStore } from 'react'
import { AccessibilityInfo } from '../styling/ports/native-host'
import { getNativeCapabilities } from '../runtime/ports/control-mode'

import { createTransparencySource } from '../runtime/ports/transparency'
type Source = ReturnType<typeof createTransparencySource>
let source: Source | undefined
function getSource() {
  return (source ??= createTransparencySource(
    () => {
      const { platform, modules } = getNativeCapabilities()
      return platform === 'android' ? modules.ThestralMaterial : undefined
    },
    () => AccessibilityInfo
  ))
}
export const observeMaterialTransparency: Source['observeMaterialTransparency'] = (fn) =>
  getSource().observeMaterialTransparency(fn)
const noSubscription = () => () => {}
export const useReduceTransparency = (enabled = true) => {
  const { subscribe, getSnapshot } = getSource()
  return useSyncExternalStore(
    enabled ? subscribe : noSubscription,
    getSnapshot,
    getSnapshot
  )
}
