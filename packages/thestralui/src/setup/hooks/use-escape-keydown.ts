'use client'

import type { KeyboardEventHandler } from 'react'
import { useCallbackRef } from '@thestralui/ui/hooks/use-callback-ref/index'
import { onEscape } from '@thestralui/web/input/escape'
import { useEscapeKeydown as useListener } from '@thestralui/ui/hooks/use-escape-keydown/index'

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
