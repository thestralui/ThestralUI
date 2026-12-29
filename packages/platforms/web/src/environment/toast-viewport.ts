type Viewport = NonNullable<ParentNode['parentElement']>
export function observeToastHeight(
  view: NonNullable<Viewport['ownerDocument']['defaultView']>,
  setViewportHeight: (height: number) => void
) {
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
