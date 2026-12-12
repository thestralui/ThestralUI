import { useSyncExternalStore } from 'react'
import { initialLargeText, observeLargeText } from './observeLargeText'

const listeners = new Set<() => void>()
let largeText: boolean | undefined
let disconnect: (() => void) | undefined

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (listeners.size === 1) {
    disconnect = observeLargeText((next) => {
      if (next === largeText) return
      largeText = next
      listeners.forEach((notify) => notify())
    })
  }
  return () => {
    listeners.delete(listener)
    if (!listeners.size) {
      disconnect?.()
      disconnect = undefined
      largeText = undefined
    }
  }
}

const snapshot = () => largeText ?? initialLargeText()
const serverSnapshot = () => false

export function useAccessibleLayout() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot)
}
