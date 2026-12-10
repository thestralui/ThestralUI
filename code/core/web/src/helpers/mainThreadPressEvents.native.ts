import { unstable_hasExternalPressOwnership } from '@thestralui/native'
import { useRef } from 'react'
import * as native from 'react-native'
import type { GestureResponderEvent } from 'react-native'

function useNativePressability(config: Parameters<typeof native.usePressability>[0]) {
  // Older hosts expose pressability only through the private module.
  const usePressability: typeof native.usePressability =
    native.usePressability ??
    (native as { default?: typeof native }).default?.usePressability ??
    require('react-native/Libraries/Pressability/usePressability').default
  return usePressability(config)
}

export function useMainThreadPressEvents(
  events: any,
  viewProps: any,
  enabled = true,
  debugName?: string | null
) {
  const initialized = useRef(false)
  const ownsResponder = useRef(false)
  const pressActive = useRef(false)
  const active = enabled && Boolean(events)
  if (active) initialized.current = true

  function endPress(e: GestureResponderEvent) {
    if (!pressActive.current) return
    pressActive.current = false
    events?.onPressOut?.(e)
  }

  // react native owns press geometry, timing and cancellation; initialize only
  // for pressable components and remove callbacks when the responder path stops.
  const handlers = useNativePressability(
    initialized.current
      ? {
          ...(active ? events : {}),
          disabled: !active || events?.disabled,
          android_disableSound: true,
          onPressIn: active
            ? (e: GestureResponderEvent) => {
                endPress(e)
                pressActive.current = true
                events.onPressIn?.(e)
              }
            : undefined,
          onPressOut: active ? endPress : undefined,
          hitSlop: viewProps.hitSlop,
          pressRectOffset: viewProps.pressRetentionOffset,
        }
      : null
  )
  if (!active || !handlers) return

  const userStartShouldSet = viewProps.onStartShouldSetResponder
  const userGrant = viewProps.onResponderGrant
  const userRelease = viewProps.onResponderRelease
  const userTerminate = viewProps.onResponderTerminate
  const userTerminationRequest = viewProps.onResponderTerminationRequest
  const userMove = viewProps.onResponderMove
  const userClick = viewProps.onClick

  viewProps.onStartShouldSetResponder = (e: GestureResponderEvent) =>
    userStartShouldSet?.(e) ||
    (!unstable_hasExternalPressOwnership() && handlers.onStartShouldSetResponder())

  viewProps.onResponderGrant = (e: GestureResponderEvent) => {
    endPress(e)
    if (unstable_hasExternalPressOwnership()) return
    userGrant?.(e)
    ownsResponder.current = true
    return handlers.onResponderGrant(e)
  }

  viewProps.onResponderRelease = (e: GestureResponderEvent) => {
    if (!ownsResponder.current) return
    ownsResponder.current = false
    if (unstable_hasExternalPressOwnership()) {
      handlers.onResponderTerminate(e)
      endPress(e)
      return
    }
    userRelease?.(e)
    handlers.onResponderRelease(e)
  }

  viewProps.onResponderTerminate = (e: GestureResponderEvent) => {
    userTerminate?.(e)
    if (ownsResponder.current) handlers.onResponderTerminate(e)
    endPress(e)
    ownsResponder.current = false
  }

  viewProps.onResponderTerminationRequest = (e: GestureResponderEvent) =>
    userTerminationRequest?.(e) ?? handlers.onResponderTerminationRequest()

  viewProps.onResponderMove = (e: GestureResponderEvent) => {
    userMove?.(e)
    if (ownsResponder.current) handlers.onResponderMove(e)
  }

  viewProps.onClick = (e: GestureResponderEvent) => {
    userClick?.(e)
    if (!unstable_hasExternalPressOwnership()) handlers.onClick(e)
  }
}
