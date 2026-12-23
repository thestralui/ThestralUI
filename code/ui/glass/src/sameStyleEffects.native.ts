import { getNativeCapabilities } from '@thestralui/constants'
import type { ComponentType } from 'react'

type Effects = {
  BlurView?: ComponentType<any>
  BlurTargetView?: ComponentType<any>
}

let effects: Effects | undefined

export function loadStyleEffects(): Effects {
  if (effects) return effects
  if (!getNativeCapabilities().modules.ExpoBlur) return (effects = {})
  try {
    return (effects = require('expo-blur'))
  } catch {
    return (effects = {})
  }
}
