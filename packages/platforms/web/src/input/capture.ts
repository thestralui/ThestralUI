type PointerHost = Pick<
  HTMLDivElement,
  'ownerDocument' | 'releasePointerCapture' | 'setPointerCapture'
>

export function capturePointer(target: PointerHost, id: number) {
  target.setPointerCapture(id)
}
export function releaseCapture(target: PointerHost | null, id: number) {
  try {
    target?.releasePointerCapture(id)
  } catch {
    // Capture can already have been lost when the component unmounts.
  }
}
export function hasSelection(target: PointerHost) {
  return (target.ownerDocument.defaultView?.getSelection()?.toString().length ?? 0) > 0
}
// Safari can start selecting text during a fast drag despite user-select.
export function blockSelection(target: PointerHost) {
  const doc = target.ownerDocument
  doc.defaultView?.getSelection()?.removeAllRanges()
  const block = (event: Event) => event.preventDefault()
  doc.addEventListener('selectstart', block, true)
  return () => doc.removeEventListener('selectstart', block, true)
}

export function isInteractiveTarget(host: unknown) {
  return !!(host as HTMLButtonElement).closest(
    'button, a, input, textarea, select, [role="button"]'
  )
}
