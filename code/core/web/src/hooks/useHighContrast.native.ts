import { useSyncExternalStore } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

const listeners = new Set<() => void>()
let high = false
let unsubscribe: (() => void) | undefined

function subscribe(listener: () => void) {
  if (
    (Platform.OS !== 'ios' && Platform.OS !== 'android') ||
    typeof AccessibilityInfo?.addEventListener !== 'function'
  )
    return () => {}
  listeners.add(listener)
  if (listeners.size === 1) {
    let current = true
    let changed = false
    const publish = (value: boolean) => {
      if (!current || high === value) return
      high = value
      listeners.forEach((notify) => notify())
    }
    const ios = Platform.OS === 'ios'
    const subscription = AccessibilityInfo.addEventListener(
      ios ? 'darkerSystemColorsChanged' : 'highTextContrastChanged',
      (value) => {
        changed = true
        publish(value)
      }
    )
    const query = ios
      ? AccessibilityInfo?.isDarkerSystemColorsEnabled?.()
      : AccessibilityInfo?.isHighTextContrastEnabled?.()
    query?.then(
      (value) => !changed && publish(value),
      () => {}
    )
    unsubscribe = () => {
      current = false
      subscription?.remove()
    }
  }
  return () => {
    listeners.delete(listener)
    if (!listeners.size) {
      unsubscribe?.()
      unsubscribe = undefined
    }
  }
}

export const useHighContrast = () =>
  useSyncExternalStore(
    subscribe,
    () => high,
    () => false
  )
