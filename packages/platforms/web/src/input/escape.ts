import type React from 'react'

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

export function onEscape(
  listener: React.KeyboardEventHandler,
  target: GlobalEventHandlers
): () => void {
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !event.isComposing && event.keyCode !== 229) {
      listener(keyboardEvent(event))
    }
  }
  target.addEventListener('keydown', handleKeyDown)
  return () => target.removeEventListener('keydown', handleKeyDown)
}
