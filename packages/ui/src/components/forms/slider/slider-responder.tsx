import type { ThestralUIElement } from '../../../styling/types/types'
import { View } from '../../../styling/types/native-view'
import { useResponderEvents } from '../../../styling/ports/responders'
import * as React from 'react'

import type { SliderResponderProps } from './slider.types'

/**
 * The slider is dragged through the responder system, and thestralui views stopped
 * carrying responder props on web. This is the same responder system
 * react-native-web runs, used directly, so dragging behaves as it did when this
 * was a react-native `View`.
 */
export const SliderResponder = ({
  disabled,
  isLocked,
  onResponderGrant,
  onResponderMove,
  onResponderRelease,
  children,
}: SliderResponderProps) => {
  const ref = React.useRef<ThestralUIElement>(null)

  const canDrag = () => !disabled && !isLocked?.()
  useResponderEvents(ref, {
    onMoveShouldSetResponderCapture: canDrag,
    onMoveShouldSetResponder: canDrag,
    onStartShouldSetResponder: canDrag,
    onResponderTerminationRequest: () => true,
    onResponderGrant,
    onResponderMove,
    onResponderRelease,
  })

  return (
    <View
      ref={ref}
      position="absolute"
      inset={0}
      justifyContent="center"
      alignItems="center"
    >
      {children}
    </View>
  )
}
