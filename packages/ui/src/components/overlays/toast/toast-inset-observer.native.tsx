import { useRef, useState } from 'react'
import { Dimensions, Platform } from '../../../styling/ports/native-host'
import { View } from '../../../styling/types/native-view'
import { type ThestralUIElement } from '../../../styling/types/types'
import { measureToastInset } from '../../../runtime/ports/toast-insets'
import type { ToastInsetObserverProps } from './toast-inset-observer'

import { getListener } from '../../../runtime/ports/listener'

export function ToastInsetObserver({ onInset, portalToRoot }: ToastInsetObserverProps) {
  const [Listener] = useState(() => getListener(Platform.OS))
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
