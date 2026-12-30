import type { RefObject } from 'react'
import type { GestureResponderHandlers } from '../types/native'

export let useResponderEvents: (
  host: RefObject<unknown>,
  handlers?: GestureResponderHandlers
) => void

export function bindStylingPortsResponders(host: {
  useResponderEvents: typeof useResponderEvents
}) {
  ;({ useResponderEvents } = host)
}
