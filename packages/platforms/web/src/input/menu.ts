type MenuItem = NonNullable<ParentNode['parentElement']>
type Owner = MenuItem['ownerDocument']
type Anchor = NonNullable<ReturnType<Owner['querySelector']>>

export function trackMenuInput(page: Owner, isUsingKeyboardRef: { current: boolean }) {
  // Capture phase ensures we set the boolean before any side effects execute
  // in response to the key or pointer event as they might depend on this value.

  const handleKeyDown = () => {
    isUsingKeyboardRef.current = true
    page.addEventListener('pointerdown', handlePointer, {
      capture: true,
      once: true,
    })
    page.addEventListener('pointermove', handlePointer, {
      capture: true,
      once: true,
    })
  }
  const handlePointer = () => (isUsingKeyboardRef.current = false)
  page.addEventListener('keydown', handleKeyDown, { capture: true })
  return () => {
    page.removeEventListener('keydown', handleKeyDown, { capture: true })
    page.removeEventListener('pointerdown', handlePointer, { capture: true })
    page.removeEventListener('pointermove', handlePointer, { capture: true })
  }
}
export function observeDragEnd(content: MenuItem | null, reset: () => void) {
  const doc = content?.ownerDocument
  doc?.addEventListener('pointerdown', reset, true)
  doc?.addEventListener('pointercancel', reset, true)
  doc?.addEventListener('pointerup', reset)
  return () => {
    reset()
    doc?.removeEventListener('pointerdown', reset, true)
    doc?.removeEventListener('pointercancel', reset, true)
    doc?.removeEventListener('pointerup', reset)
  }
}
export function observeAnchorScroll(
  view: NonNullable<Owner['defaultView']>,
  getContent: () => MenuItem | null,
  getReference: () => unknown,
  dismiss: () => void
) {
  const handleScroll = (event: Event) => {
    const scrolled = event.target as ReturnType<MenuItem['getRootNode']> | null
    if (!scrolled) return
    // never dismiss when scrolling within the menu's own content
    const content = getContent()
    if (content?.contains(scrolled)) return
    // resolve the menu's anchor element (the trigger). a virtual reference
    // (e.g. a context menu pinned to a point) may expose its DOM origin
    // via `contextElement`.
    const reference = getReference() as
      | Anchor
      | { contextElement?: Anchor | null }
      | null
      | undefined
    const anchor =
      reference && 'nodeType' in reference
        ? reference
        : (reference?.contextElement ?? null)
    // when we can see the anchor element, only dismiss if the scrolled
    // container actually contains it - i.e. this scroll moved the menu
    // relative to the viewport. window/document scrolls have `document`
    // as the target, which contains the anchor, so those still dismiss.
    if (anchor && !scrolled.contains(anchor)) return
    dismiss()
  }
  view.addEventListener('scroll', handleScroll, { capture: true, passive: true })
  return () => {
    view.removeEventListener('scroll', handleScroll, { capture: true })
  }
}
export function dispatchSelection(
  menuItemEl: MenuItem,
  type: string,
  onSelect?: (event: Event) => void
) {
  const itemSelectEvent = new CustomEvent(type, {
    bubbles: true,
    cancelable: true,
  })
  menuItemEl.addEventListener(type, (event) => onSelect?.(event), {
    once: true,
  })
  // Dispatch synchronously for cancellation, but keep the command's
  // React updates in the same commit as closing the menu. Flushing
  // here mounts an autofocus target while its page is still inert.
  menuItemEl.dispatchEvent(itemSelectEvent)
  return itemSelectEvent
}
export function beforeSelection(
  item: MenuItem,
  start: () => void,
  dispatch: (target: MenuItem, event: CustomEvent) => void
) {
  const before = new CustomEvent('menu.beforeSelect')
  item.addEventListener(before.type, start, { once: true })
  dispatch(item, before)
}
