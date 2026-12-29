'use client'

import type { KeyboardEventHandler } from 'react'
import { useCallbackRef } from '@thestralui/use-callback-ref'
import { onEscape } from './escape'
import { useEscapeKeydown as useListener } from './useEscapeKeydown'

function observe(listener: KeyboardEventHandler, owner?: Parameters<typeof onEscape>[1]) {
  const target = owner ?? (typeof document === 'undefined' ? undefined : document)
  if (target) return onEscape(listener, target)
}

export function useEscapeKeydown(
  onEscapeKeyDownProp?: KeyboardEventHandler,
  ownerDocument?: Document
): void {
  useListener(useCallbackRef(onEscapeKeyDownProp), ownerDocument, observe)
}
