import type { SystemPreferences, PreferenceUpdate } from './contracts/preferences'
export type { SystemPreferences, PreferenceUpdate } from './contracts/preferences'
import { useSyncExternalStore } from 'react'

export type HapticFeedback =
  | 'selection'
  | 'light'
  | 'medium'
  | 'heavy'
  | 'success'
  | 'warning'
  | 'error'

export type {
  SymbolEffect,
  SystemSymbolProps,
} from '@thestralui/helpers-thestralui/ControlSymbol'

const defaultPreferences = {
  boldText: false,
  buttonShapes: false,
  reduceMotion: false,
  reduceTransparency: false,
  increaseContrast: false,
  differentiateWithoutColor: false,
  onOffLabels: false,
  preferCrossFade: false,
}

export function makePreferenceStore(observe: (receive: PreferenceUpdate) => () => void) {
  const listeners = new Set<() => void>()
  let value = defaultPreferences
  let stop: (() => void) | undefined
  function subscribe(listener: () => void) {
    listeners.add(listener)
    if (listeners.size === 1) {
      stop = observe((changes) => {
        if (
          !Object.entries(changes).some(
            ([key, next]) => value[key as keyof SystemPreferences] !== next
          )
        )
          return
        value = { ...value, ...changes }
        listeners.forEach((notify) => notify())
      })
    }
    return () => {
      listeners.delete(listener)
      if (!listeners.size) {
        stop?.()
        stop = undefined
      }
    }
  }
  const snapshot = () => value
  const serverSnapshot = () => defaultPreferences
  return () => useSyncExternalStore(subscribe, snapshot, serverSnapshot)
}
