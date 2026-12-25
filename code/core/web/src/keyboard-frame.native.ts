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
        subscriptions.push(
          Keyboard.addListener('keyboardWillShow', show),
          Keyboard.addListener('keyboardWillChangeFrame', (event) => {
            const { height, screenY } = event.endCoordinates
            if (height <= 0 || screenY >= Dimensions.get('screen').height) hide()
            else show(event)
          }),
          Keyboard.addListener('keyboardWillHide', hide)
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
