import { View } from 'react-native'

import type { SliderResponderProps } from './types'

export const SliderResponder = ({
  disabled = false,
  onResponderGrant,
  onResponderMove,
  onResponderRelease,
  children,
}: SliderResponderProps) => {
  return (
    <View
      onMoveShouldSetResponderCapture={() => !disabled}
      onMoveShouldSetResponder={() => !disabled}
      onStartShouldSetResponder={() => !disabled}
      onResponderTerminationRequest={() => disabled}
      onResponderGrant={onResponderGrant}
      onResponderMove={onResponderMove}
      onResponderRelease={onResponderRelease}
      style={{
        inset: 0,
        position: 'absolute',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      {children}
    </View>
  )
}
