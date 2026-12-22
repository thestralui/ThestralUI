import { getNativeCapabilities } from '@thestralui/constants'
import type { ComponentType } from 'react'

export function loadStyleEffects(): {
  BlurView?: ComponentType<any>
  BlurTargetView?: ComponentType<any>
} {
  if (!getNativeCapabilities().modules.ExpoBlur) return {}
  try {
    return require('expo-blur')
  } catch {
    return {}
  }
}
