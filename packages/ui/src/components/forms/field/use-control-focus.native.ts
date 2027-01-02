import { useEffect, useRef, type RefObject } from 'react'
import { requestReaderFocus } from '../../../behaviors/accessibility/readerFocus.native'
import { useEvent } from '../../../runtime/event'
import { useRegisterFocusable } from '../../../runtime/overlay/registry'

export function useControlFocus<T extends { focus?(): void }>(
  target: RefObject<T | null>,
  id?: string,
  disabled?: boolean
) {
  const register = useRegisterFocusable()
  const focus = useEvent(() => {
    if (disabled) return
    target.current?.focus?.()
    requestReaderFocus(target.current)
  })
  useEffect(() => {
    if (id) return register(id, { focus, disabled })
  }, [id, disabled, focus, register])
  return useRef({ focus })
}
