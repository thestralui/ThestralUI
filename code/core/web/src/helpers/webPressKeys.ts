import type { KeyboardEvent, FocusEvent } from 'react'

type Host = Record<string, any>
type KeyEvent = KeyboardEvent<HTMLElement>

function eligible(event: KeyEvent) {
  return (
    !event.defaultPrevented &&
    !event.nativeEvent.isComposing &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    event.currentTarget === event.target &&
    !event.currentTarget.isContentEditable
  )
}

// Keep key ownership on the actual host. A press can re-render the owner
// between down and up or remove the focused element altogether.
export function webPressKeys(
  props: Host,
  role: string,
  pressIn?: (event: any) => void,
  pressOut?: (event: any) => void
) {
  const { onKeyDown, onKeyUp, onBlur } = props
  const release = (event: KeyEvent | FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.hasAttribute('data-press-key')) return
    event.currentTarget.removeAttribute('data-press-key')
    pressOut?.(event)
  }
  props.onKeyDown = (event: KeyEvent) => {
    onKeyDown?.(event)
    if (!eligible(event)) return
    if (event.key !== 'Enter' && (event.key !== ' ' || role === 'link')) return
    event.preventDefault()
    if (event.repeat) return
    const host = event.currentTarget
    host.setAttribute('data-press-key', event.key)
    pressIn?.(event)
    host.click()
  }
  props.onKeyUp = (event: KeyEvent) => {
    onKeyUp?.(event)
    if (event.currentTarget.getAttribute('data-press-key') === event.key) release(event)
  }
  props.onBlur = (event: FocusEvent<HTMLElement>) => {
    if (event.currentTarget === event.target) release(event)
    onBlur?.(event)
  }
}
