'use client'

// via radix-ui
import { useCallbackRef } from '@thestralui/use-callback-ref'
import React from 'react'

// Escape is observed at the document, outside React's delegated event system.
// Keep the underlying DOM event intact for other listeners and forward browser
// accessors and methods with their original receiver.
function keyboardEvent(event: KeyboardEvent): React.KeyboardEvent {
  return new Proxy(event, {
    get(target, key) {
      switch (key) {
        case 'nativeEvent':
          return target
        case 'persist':
          return () => {}
        case 'isDefaultPrevented':
          return () => target.defaultPrevented
        case 'isPropagationStopped':
          return () => target.cancelBubble
        case 'locale':
          return ''
      }
      const value = Reflect.get(target, key, target)
      return typeof value === 'function' ? value.bind(target) : value
    },
  }) as KeyboardEvent & React.KeyboardEvent
}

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
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.isComposing && event.keyCode !== 229) {
        onEscapeKeyDown(keyboardEvent(event))
      }
    }

    target.addEventListener('keydown', handleKeyDown)
    return () => target.removeEventListener('keydown', handleKeyDown)
  }, [onEscapeKeyDown, ownerDocument])
}
