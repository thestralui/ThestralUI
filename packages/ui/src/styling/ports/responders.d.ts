import type { RefObject } from 'react'
import type { GestureResponderHandlers } from '../types/native'

export function useResponderEvents(
  host: RefObject<unknown>,
  handlers?: GestureResponderHandlers
): void
