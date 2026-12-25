import React from 'react'
import * as ReactNative from 'react-native'
import {
  Dimensions,
  Keyboard,
  Platform,
  type KeyboardEvent,
  type KeyboardMetrics,
} from 'react-native'

function createKeyboardFrameStore(beforeAnimation: boolean) {
  let frame = Keyboard.metrics?.() ?? undefined
  return {
    getSnapshot: () => frame,
    subscribe(notify: () => void) {
      frame = Keyboard.metrics?.() ?? undefined
      const show = (event: KeyboardEvent) => {
        frame = event.endCoordinates
        notify()
      }
      const hide = () => {
        frame = undefined
        notify()
      }
      const subscriptions = [
        Keyboard.addListener('keyboardDidShow', show),
        Keyboard.addListener('keyboardDidHide', hide),
      ]
      if (beforeAnimation && Platform.OS === 'ios') {
        const animate = (event: KeyboardEvent) => {
          // Interactive moves have zero duration and already track the finger.
          if (event.duration > 0) Keyboard.scheduleLayoutAnimation?.(event)
        }
        const sync = (event: KeyboardEvent) => {
          const { height, screenY } = event.endCoordinates
          if (height <= 0 || screenY >= Dimensions.get('screen').height) hide()
          else show(event)
        }
        const move = (event: KeyboardEvent) => {
          animate(event)
          sync(event)
        }
        subscriptions.push(
          Keyboard.addListener('keyboardDidChangeFrame', sync),
          Keyboard.addListener('keyboardWillShow', move),
          Keyboard.addListener('keyboardWillChangeFrame', move),
          Keyboard.addListener('keyboardWillHide', (event) => {
            animate(event)
            hide()
          })
        )
      }
      if (Platform.OS === 'android') {
        const refresh = () => {
          frame = Keyboard.metrics?.() ?? undefined
          notify()
        }
        const resize = Dimensions.addEventListener?.('change', refresh)
        const resume =
          'AppState' in ReactNative &&
          ReactNative.AppState?.addEventListener?.('change', (state) => {
            if (state === 'active') refresh()
          })
        if (resize) subscriptions.push(resize)
        if (resume) subscriptions.push(resume)
      }
      return () => subscriptions.forEach((subscription) => subscription.remove())
    },
  }
}

export function useKeyboardFrame(beforeAnimation = true): KeyboardMetrics | undefined {
  const store = React.useMemo(
    () => createKeyboardFrameStore(beforeAnimation),
    [beforeAnimation]
  )
  return React.useSyncExternalStore(store.subscribe, store.getSnapshot)
}
