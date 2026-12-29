import { isAndroid } from '../environment/constants'
import { useLayoutEffect, useRef } from 'react'
import { type GestureResponderEvent, View } from 'react-native'

import type { SliderResponderProps } from '../../../../contracts/src/input/gestures'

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
  // iOS can transfer a drag to a parent without a release. Keep the last
  // accepted sample and its original binding when the slider gets disabled.
  const contact = useRef<{
    event: GestureResponderEvent
    end: typeof onResponderRelease
  } | null>(null)
  function finish(event?: GestureResponderEvent) {
    const active = contact.current
    contact.current = null
    if (active) active.end(event ?? active.event)
  }
  useLayoutEffect(() => {
    if (!isAndroid && disabled) finish()
  }, [disabled])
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
          : (event) => {
              if (!canRespond()) return
              event.persist?.()
              contact.current = { event, end: onResponderRelease }
              onResponderGrant(event)
            }
      }
      onResponderStart={isAndroid ? accepts : undefined}
      onResponderMove={
        isAndroid
          ? (event) => {
              if (accepts(event)) onResponderMove(event)
            }
          : (event) => {
              if (!contact.current) return
              event.persist?.()
              contact.current = { event, end: onResponderRelease }
              onResponderMove(event)
            }
      }
      onResponderRelease={
        isAndroid
          ? (event) => {
              const complete = accepts(event)
              cancel()
              if (complete) onResponderRelease(event)
            }
          : finish
      }
      onResponderTerminate={isAndroid ? cancel : () => finish()}
      style={{
        // SliderHorizontal already resolves the logical edges and gesture
        // direction. Keep Yoga from mirroring those physical positions again.
        direction: 'ltr',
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
