'use client'

// via radix-ui
import { useCallbackRef } from '@thestralui/use-callback-ref'
import React from 'react'
import { onEscape } from './escape'

/**
 * Listens for when the escape key is down
 */
export function useEscapeKeydown(
  onEscapeKeyDownProp?: React.KeyboardEventHandler,
  ownerDocument?: Document
): void {
  const onEscapeKeyDown = useCallbackRef(onEscapeKeyDownProp)

  React.useEffect(() => {
    const target =
      ownerDocument ?? (typeof document === 'undefined' ? undefined : document)
    if (target) return onEscape(onEscapeKeyDown, target)
  }, [onEscapeKeyDown, ownerDocument])
}
