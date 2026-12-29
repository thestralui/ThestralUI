import { getDocumentWindow } from '../rendering/document/response'
const moveChanged = 'thestralui:card-move'
export const cardMoveHost = {
  ownerOf: (
    control: React.ComponentRef<'span'>
  ): React.ComponentRef<'span'>['ownerDocument'] => control.ownerDocument,
  observe(doc: React.ComponentRef<'span'>['ownerDocument'], sync: () => void) {
    doc.addEventListener(moveChanged, sync)
    return () => doc.removeEventListener(moveChanged, sync)
  },
  announce(doc: React.ComponentRef<'span'>['ownerDocument']) {
    doc.dispatchEvent(new Event(moveChanged))
  },
  listenForCancel(doc: React.ComponentRef<'span'>['ownerDocument'], cancel: () => void) {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return
      event.preventDefault()
      event.stopPropagation()
      cancel()
    }
    doc.addEventListener('keydown', onKey, true)
    return () => doc.removeEventListener('keydown', onKey, true)
  },
}

export function observeCommands(dispatch: (key: string, event: KeyboardEvent) => void) {
  const host = getDocumentWindow()!
  function onKey(event: KeyboardEvent) {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.repeat ||
      event.altKey ||
      !(event.metaKey || event.ctrlKey) ||
      host.document.querySelector('[aria-modal="true"]')
    )
      return
    const key = event.key.toLowerCase()
    // Text editors own their local undo manager.
    if (
      key === 'z' &&
      event.target instanceof host.Element &&
      event.target.closest(
        'input,textarea,[contenteditable]:not([contenteditable="false"])'
      )
    )
      return
    dispatch(key, event)
  }
  host.addEventListener('keydown', onKey, true)
  return () => host.removeEventListener('keydown', onKey, true)
}
