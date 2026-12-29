'use client'

import { useEffect, type KeyboardEventHandler } from 'react'

export function useEscapeKeydown<Owner>(
  onEscapeKeyDown: KeyboardEventHandler,
  ownerDocument: Owner | undefined,
  observe: (listener: KeyboardEventHandler, owner?: Owner) => void | (() => void)
): void {
  useEffect(
    () => observe(onEscapeKeyDown, ownerDocument),
    [observe, onEscapeKeyDown, ownerDocument]
  )
}
