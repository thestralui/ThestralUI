import { useSyncExternalStore } from 'react'
import { AccessibilityInfo } from 'react-native'
import { getNativeCapabilities } from '@thestralui/constants'

import { createTransparencySource } from './transparency'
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
