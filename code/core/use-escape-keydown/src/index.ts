'use client'

// via radix-ui
import { useCallbackRef } from '@thestralui/use-callback-ref'
import React from 'react'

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
    if (!target) return
    const handleKeyDown = (event: React.KeyboardEvent) => {
      if (event.key === 'Escape') {
        onEscapeKeyDown(event)
      }
    }

    target.addEventListener(
      'keydown',
      // @ts-expect-error
      handleKeyDown
    )

    return () => {
      target.removeEventListener(
        'keydown',
        // @ts-expect-error
        handleKeyDown
      )
    }
  }, [onEscapeKeyDown, ownerDocument])
}
