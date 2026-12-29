import { ThestralUIProvider as renderer } from '../environment/component-host'

export function listenForSearchShortcut(
  open: () => void | false,
  searchKey: string,
  field = false
) {
  const view = renderer.view()
  if (!view) return
  const shortcut = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey)
      return
    const command = event.metaKey || event.ctrlKey
    if (command ? event.key.toLowerCase() !== 'k' : event.key !== searchKey) return
    if (
      !command &&
      event.target instanceof view.Element &&
      event.target.closest(
        'input, textarea, select, [contenteditable]:not([contenteditable="false"])'
      )
    )
      return
    if (view.document.querySelector('[aria-modal="true"]')) return
    if (open() !== false) event.preventDefault()
  }
  // The mounted field handles the shortcut before the sidebar considers navigation.
  view.addEventListener('keydown', shortcut, field)
  return () => view.removeEventListener('keydown', shortcut, field)
}
