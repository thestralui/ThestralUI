import { DocumentMarker } from '../rendering/document-marker'
type Viewport = NonNullable<ParentNode['parentElement']>
export function observeToastHeight(setViewportHeight: (height: number) => void) {
  const view = DocumentMarker.owner()?.defaultView
  if (!view) return
  const resize = () => setViewportHeight(view.innerHeight)
  resize()
  view.addEventListener('resize', resize)
  return () => view.removeEventListener('resize', resize)
}
export function observeToastShortcut(
  viewport: Viewport,
  hotkey: readonly string[],
  expand: () => void
) {
  const doc = viewport.ownerDocument
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing || event.repeat) return
    const target = event.target as Viewport | null
    if (
      target?.isContentEditable ||
      target?.closest?.('input, textarea, select, [role="textbox"]')
    )
      return
    if (!hotkey.every((key) => (event as any)[key] || event.code === key)) return
    if (viewport.closest('[inert], [hidden], [aria-hidden="true"]')) return
    viewport.focus()
    if (doc.activeElement !== viewport) return
    // Claim the shortcut only after this viewport accepted focus.
    event.preventDefault()
    expand()
  }
  doc.addEventListener('keydown', handleKeyDown)
  return () => doc.removeEventListener('keydown', handleKeyDown)
}

export function revealToastBottom(host: unknown) {
  const view = (host as Viewport | null)?.ownerDocument?.defaultView
  if (view && host instanceof view.HTMLElement) host.scrollTop = host.scrollHeight
}
export function toastHeight(host: unknown) {
  return (host as Viewport | null)?.offsetHeight
}
export function toastContains(viewport: Viewport, target: unknown) {
  return viewport.contains(target as ReturnType<Viewport['getRootNode']> | null)
}
export function toastFocused(viewport: Viewport) {
  return toastContains(viewport, viewport.ownerDocument.activeElement)
}
export function focusAdjacentToast(current: Viewport) {
  const viewport = current.closest<Viewport>('[data-toast-viewport]')
  if (!viewport || !toastFocused(current)) return
  const cards = Array.from(
    viewport.querySelectorAll<Viewport>('[data-toast-card]')
  ).filter((card) => !card.closest('[inert], [aria-hidden="true"]'))
  const index = cards.indexOf(current)
  ;(cards[index + 1] ?? cards[index - 1] ?? viewport).focus()
}
