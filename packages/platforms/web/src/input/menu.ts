import { DocumentMarker } from '../rendering/document-marker'
type MenuItem = NonNullable<ParentNode['parentElement']>
type Owner = MenuItem['ownerDocument']
type Anchor = NonNullable<ReturnType<Owner['querySelector']>>

export function trackMenuInput(isUsingKeyboardRef: { current: boolean }) {
  const page = DocumentMarker.owner()
  if (!page) return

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
  getContent: () => MenuItem | null,
  getReference: () => unknown,
  dismiss: () => void
) {
  const view = DocumentMarker.owner()?.defaultView
  if (!view) return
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

export function focusFirst(
  candidates: MenuItem[],
  options: FocusOptions & { focusVisible?: boolean }
) {
  const owner = candidates[0]?.ownerDocument
  if (!owner) return
  const PREVIOUSLY_FOCUSED_ELEMENT = owner.activeElement
  for (const candidate of candidates) {
    // if focus is already where we want to go, we don't want to keep going through the candidates
    if (candidate === PREVIOUSLY_FOCUSED_ELEMENT) return
    candidate.focus(options)
    if (owner.activeElement !== PREVIOUSLY_FOCUSED_ELEMENT) return
  }
}

export function isVisibleCommand(node: MenuItem) {
  if (node.closest('[inert],[hidden],[aria-hidden="true"],[aria-disabled="true"]'))
    return false
  return node.checkVisibility?.({ checkVisibilityCSS: true, checkOpacity: true }) ?? true
}

export function selectionEvent(type: string, target: unknown) {
  const event = new Event(type, { cancelable: true })
  Object.defineProperty(event, 'target', { value: target })
  return event
}

export function activeMenuItem(host: unknown): Anchor | null | undefined {
  const root = (host as MenuItem | null)?.getRootNode() as Owner | ShadowRoot | undefined
  return root?.activeElement
}
export function commandLabel(host: unknown) {
  return (host as MenuItem | null)?.textContent?.trim()
}
export function focusCommand(
  host: unknown,
  options?: FocusOptions & { focusVisible?: boolean }
) {
  ;(host as MenuItem | null)?.focus(options)
}
export function focusMatch(host: unknown) {
  const item = host as MenuItem
  if (item.isConnected) item.focus()
}
export function menuKeyOrigin(target: MenuItem, panel: unknown) {
  return {
    inside: target.closest('[data-thestralui-menu-content]') === panel,
    editing: target.isContentEditable || !!target.closest('input,textarea,select'),
    frame:
      target.hasAttribute('data-thestralui-menu-content') ||
      target.hasAttribute('data-thestralui-menu-scroll'),
  }
}
export function menuContains(host: unknown, target: unknown) {
  return (host as MenuItem).contains(target as ReturnType<MenuItem['getRootNode']> | null)
}
export function nestedCommand(event: unknown) {
  const { target, currentTarget } = event as { target: MenuItem; currentTarget: MenuItem }
  const nested = target?.closest?.(
    'a[href],button,input,select,textarea,[contenteditable="true"],[role="button"]'
  )
  return nested && nested !== currentTarget && currentTarget.contains(nested)
}
export function clickCommand(host: unknown) {
  ;(host as MenuItem | null)?.click()
}
export function movedIntoPanel(host: unknown, target: unknown) {
  const destination = target as ReturnType<MenuItem['getRootNode']> | null
  return destination?.nodeType && (host as MenuItem | null)?.contains(destination)
}
export function commandBounds(host: unknown) {
  return (host as MenuItem | null)?.getBoundingClientRect()
}
export function submenuSide(host: unknown) {
  const content = host as MenuItem
  return (
    content.dataset.side || content.querySelector<MenuItem>('[data-side]')?.dataset.side
  )
}
export function focusVisibleCommand(host: unknown) {
  const content = host as MenuItem
  const item = Array.from(
    content.querySelectorAll<MenuItem>('[role^="menuitem"]:not([data-disabled])')
  ).find(isVisibleCommand)
  if (!item) return false
  item.focus({ focusVisible: true })
  return true
}
export function focusSubmenu(host: unknown) {
  const root = host as MenuItem | null
  const content = root?.querySelector?.<MenuItem>('[data-thestralui-menu-content]')
  ;(content || root)?.focus({ preventScroll: true })
}
