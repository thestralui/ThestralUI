import { isAndroid } from '@thestralui/constants'
import { useLayoutEffect, useRef } from 'react'
import { type GestureResponderEvent, View } from 'react-native'

import type { SliderResponderProps } from './types'

export const SliderResponder = ({
  disabled = false,
  isLocked,
  onResponderGrant,
  onResponderMove,
  onResponderRelease,
  children,
}: SliderResponderProps) => {
  const pointer = useRef<GestureResponderEvent['nativeEvent']['identifier'] | null>(null)
  const interrupted = useRef(false)
  function cancel() {
    interrupted.current = true
  }
  useLayoutEffect(() => {
    if (!isAndroid) return
    if (disabled) cancel()
    return cancel
  }, [disabled])
  // Thumb locks are registered during commit, after the parent renders.
  const canRespond = () => !disabled && !isLocked?.()
  function accepts({ nativeEvent }: GestureResponderEvent) {
    if (
      !canRespond() ||
      nativeEvent.touches?.length > 1 ||
      (pointer.current != null && pointer.current !== nativeEvent.identifier)
    )
      cancel()
    return !interrupted.current
  }
  return (
    <View
      onMoveShouldSetResponderCapture={canRespond}
      onMoveShouldSetResponder={canRespond}
      onStartShouldSetResponder={canRespond}
      onResponderTerminationRequest={() => !canRespond()}
      onResponderGrant={
        isAndroid
          ? (event) => {
              pointer.current = event.nativeEvent.identifier
              interrupted.current = false
              if (accepts(event)) onResponderGrant(event)
            }
          : onResponderGrant
      }
      onResponderStart={isAndroid ? accepts : undefined}
      onResponderMove={
        isAndroid
          ? (event) => {
              if (accepts(event)) onResponderMove(event)
            }
          : onResponderMove
      }
      onResponderRelease={
        isAndroid
          ? (event) => {
              const complete = accepts(event)
              cancel()
              if (complete) onResponderRelease(event)
            }
          : onResponderRelease
      }
      onResponderTerminate={isAndroid ? cancel : undefined}
      style={{
        // SliderHorizontal already resolves the logical edges and gesture
        // direction. Keep Yoga from mirroring those physical positions again.
        direction: isAndroid ? 'ltr' : undefined,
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
