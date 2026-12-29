import { useSyncExternalStore } from 'react'
import { AccessibilityInfo } from '../styling/ports/native-host'
import { getNativeCapabilities } from '../runtime/ports/control-mode'

import { createTransparencySource } from '../runtime/ports/transparency'
const { subscribe, observeMaterialTransparency, getSnapshot } = createTransparencySource(
  () => {
    const { platform, modules } = getNativeCapabilities()
    return platform === 'android' ? modules.ThestralMaterial : undefined
  },
  () => AccessibilityInfo
)
export { observeMaterialTransparency }
const noSubscription = () => () => {}
export const useReduceTransparency = (enabled = true) =>
  useSyncExternalStore(enabled ? subscribe : noSubscription, getSnapshot, getSnapshot)
