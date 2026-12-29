import { useRef } from 'react'
import { Dimensions, Platform } from 'react-native'
import { View, type ThestralUIElement } from '@thestralui/core'
import { measureToastInset } from './toastInsets'
import type { ToastInsetObserverProps } from './ToastInsetObserver'

import { getListener } from './safeAreaListener'

const Listener = getListener(Platform.OS)

export function ToastInsetObserver({ onInset, portalToRoot }: ToastInsetObserverProps) {
  const host = useRef<ThestralUIElement>(null)
  const generation = useRef(0)
  if (!Listener) return null
  return (
    <View
      ref={host}
      collapsable={false}
      position="absolute"
      inset={0}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
    >
      <Listener
        onChange={({ insets }) => {
          measureToastInset(
            host,
            generation,
            portalToRoot,
            insets.bottom,
            () => Dimensions.get('window').height,
            onInset
          )
        }}
      />
    </View>
  )
}
