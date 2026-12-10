import { searchKey } from './searchKeys'

export function listenForSearchShortcut(open: () => void | false, field = false) {
  const shortcut = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey)
      return
    const command = event.metaKey || event.ctrlKey
    if (command ? event.key.toLowerCase() !== 'k' : event.key !== searchKey) return
    if (
      !command &&
      event.target instanceof Element &&
      event.target.closest(
        'input, textarea, select, [contenteditable]:not([contenteditable="false"])'
      )
    )
      return
    if (document.querySelector('[aria-modal="true"]')) return
    if (open() !== false) event.preventDefault()
  }
  // The mounted field handles the shortcut before the sidebar considers navigation.
  window.addEventListener('keydown', shortcut, field)
  return () => window.removeEventListener('keydown', shortcut, field)
}
