// Web focus restoration belongs to FocusScope.
import { setRef } from '../../../runtime/refs/compose-refs'
import { type ThestralUIElement } from '../../../styling/types/types'
import { useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useReducer, useRef } from 'react'

export function useNativeFocusReturn(
  open: boolean | undefined,
  trigger: React.RefObject<ThestralUIElement | null>
) {
  // A mounted trigger doesn't necessarily own this opening. Associate a press
  // with the commit that accepts it so a refused change cannot claim a later one.
  const [request, markTrigger] = useReducer((n: number) => n + 1, 0)
  const previous = useRef(request)
  const wasOpen = useRef(false)
  useIsomorphicLayoutEffect(() => {
    if (open && !wasOpen.current && previous.current === request) setRef(trigger, null)
    previous.current = request
    wasOpen.current = !!open
  }, [open, request, trigger])
  return markTrigger
}

export const useNativeCloseAutoFocus: typeof import('./use-native-focus-return.native').useNativeCloseAutoFocus =
  () => {}

export const useNativeFocusEnter: typeof import('./use-native-focus-return.native').useNativeFocusEnter =
  () => {}
