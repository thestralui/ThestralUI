import React from 'react'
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
        const move = (event: KeyboardEvent) => {
          animate(event)
          const { height, screenY } = event.endCoordinates
          if (height <= 0 || screenY >= Dimensions.get('screen').height) hide()
          else show(event)
        }
        subscriptions.push(
          Keyboard.addListener('keyboardWillShow', move),
          Keyboard.addListener('keyboardWillChangeFrame', move),
          Keyboard.addListener('keyboardWillHide', (event) => {
            animate(event)
            hide()
          })
        )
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
