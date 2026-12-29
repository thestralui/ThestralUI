import { useLayoutEffect, useMemo, useRef } from 'react'
import type { PressHandlers } from './pressability'

type PressConfig<Event> = {
  disabled?: boolean | null
  delayPressStart?: number
  delayPressEnd?: number
  onPressStart?: (event: Event) => void
  onPressEnd?: (event: Event) => void
  onPressChange?: (active: boolean) => void
}

export function useResponderPress<Event, Handlers extends PressHandlers<Event>>(
  config: PressConfig<Event>,
  usePressability: (config: {
    delayPressIn?: number
    delayPressOut?: number
    onPressIn(event: Event): void
    onPressOut(event: Event): void
  }) => Handlers | null
) {
  const {
    delayPressStart,
    delayPressEnd,
    onPressStart,
    onPressEnd,
    onPressChange,
    ...rest
  } = config
  const handlers = usePressability({
    ...rest,
    delayPressIn: delayPressStart,
    delayPressOut: delayPressEnd,
    onPressIn(event) {
      onPressStart?.(event)
      onPressChange?.(true)
    },
    onPressOut(event) {
      onPressEnd?.(event)
      onPressChange?.(false)
    },
  })
  // Pressability checks disabled when claiming a touch, but an existing grant
  // keeps its timers until release or termination, even across a re-enable.
  const grant = useRef<Event | null>(null)
  useLayoutEffect(() => {
    if (!config.disabled || !grant.current) return
    const event = grant.current
    grant.current = null
    handlers?.onResponderTerminate(event)
  }, [config.disabled, handlers])
  return useMemo((): typeof handlers => {
    if (!handlers) return null
    return {
      ...handlers,
      onResponderGrant(event: Event) {
        if (!handlers.onStartShouldSetResponder()) return false
        grant.current = event
        return handlers.onResponderGrant(event)
      },
      onResponderMove(event: Event) {
        if (grant.current) handlers.onResponderMove(event)
      },
      onResponderRelease(event: Event) {
        if (!grant.current) return
        grant.current = null
        handlers.onResponderRelease(event)
      },
      onResponderTerminate(event: Event) {
        if (!grant.current) return
        grant.current = null
        handlers.onResponderTerminate(event)
      },
    }
  }, [handlers])
}

export function createPanResponder<Options, Instance>(
  create: (options: Options) => Instance
) {
  return Object.assign(() => null, { create })
}
