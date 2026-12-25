import { useSyncExternalStore } from 'react'
import { AccessibilityInfo } from 'react-native'
import { getNativeCapabilities } from '@thestralui/constants'

type MaterialSettings = {
  isTransparencyReduced?: () => boolean
  addListener: (
    name: 'transparencyChanged',
    listener: (event: { reduced: boolean }) => void
  ) => { remove: () => void }
}

export function observeMaterialTransparency(receive: (value: boolean) => void) {
  // React Native only implements its transparency setting on Apple platforms.
  const { platform, modules } = getNativeCapabilities()
  const material: MaterialSettings | undefined =
    platform === 'android' ? modules.ThestralMaterial : undefined
  if (!material?.isTransparencyReduced) return
  // Events already queued on the JS thread can outlive their Android window.
  // Never let an old listener change the policy of a newly mounted surface.
  let active = true
  const subscription = material.addListener('transparencyChanged', ({ reduced }) => {
    if (active) receive(reduced)
  })
  receive(material.isTransparencyReduced())
  return () => {
    active = false
    subscription.remove()
  }
}

// one Reduce Transparency subscription shared by every Glass
let reduced = false
let stopTransparency: (() => void) | undefined
const listeners = new Set<() => void>()

function setReduced(value: boolean) {
  if (value === reduced) return
  reduced = value
  listeners.forEach((listener) => listener())
}

function observeTransparency() {
  let active = true
  let changed = false
  const subscription = AccessibilityInfo.addEventListener?.(
    'reduceTransparencyChanged',
    (value) => {
      changed = true
      if (active) setReduced(value)
    }
  )
  AccessibilityInfo.isReduceTransparencyEnabled?.().then(
    (value) => active && !changed && setReduced(value),
    () => {}
  )
  return () => {
    active = false
    subscription?.remove()
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (listeners.size === 1) {
    stopTransparency = observeMaterialTransparency(setReduced) ?? observeTransparency()
  }
  return () => {
    listeners.delete(listener)
    if (!listeners.size) {
      stopTransparency?.()
      stopTransparency = undefined
    }
  }
}

const noSubscription = () => () => {}
export const useReduceTransparency = (enabled = true) =>
  useSyncExternalStore(
    enabled ? subscribe : noSubscription,
    () => reduced,
    () => reduced
  )
