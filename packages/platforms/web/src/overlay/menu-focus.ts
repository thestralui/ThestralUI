import { DocumentMarker } from '../rendering/document-marker'

type Host = NonNullable<ParentNode['parentElement']>

export function menuDirection(node: unknown) {
  const view = (node as Host | null)?.ownerDocument?.defaultView
  if (view && node instanceof view.HTMLElement)
    return view.getComputedStyle(node).direction === 'rtl' ? 'rtl' : 'ltr'
}

export function menuOpener(): Host['ownerDocument']['activeElement'] {
  const doc = DocumentMarker.owner()
  const opener = doc?.activeElement
  return opener && opener !== doc?.body ? opener : null
}

export function observePendingMenu(
  node: unknown,
  dismiss: (event: KeyboardEvent | PointerEvent) => void
) {
  const doc = (node as Host | null)?.ownerDocument ?? DocumentMarker.owner()
  doc?.addEventListener('keydown', dismiss)
  doc?.addEventListener('pointerdown', dismiss)
  return () => {
    doc?.removeEventListener('keydown', dismiss)
    doc?.removeEventListener('pointerdown', dismiss)
  }
}

export function isMenuAnchor(node: unknown): node is Host {
  const view = (node as Host | null)?.ownerDocument?.defaultView
  return !!view && node instanceof view.Element
}

export function focusMenuCommand(node: unknown) {
  ;(node as Host | null)
    ?.querySelector<Host>('[role^="menuitem"]:not([data-disabled])')
    ?.focus()
}
export function menuTriggerContains(host: unknown, target: unknown) {
  return (host as Host | null)?.contains(target as ReturnType<Host['getRootNode']>)
}
export function menuTriggerOrder(first: unknown, second: unknown) {
  return first && second && (first as Host).compareDocumentPosition(second as Host) & 2
    ? 1
    : -1
}

export function menuKeyTarget(host: unknown, target: unknown) {
  const node = target as Host
  return {
    own: node.closest('[data-thestralui-menu-content]') === host,
    opensSubmenu: !!node.closest('[aria-haspopup="menu"]'),
  }
}

// A dialog opened by a command may still isolate the trigger during this frame.
// Recheck the component's ownership when the dialog releases focus.
export function restoreMenuTrigger(host: unknown, released: () => void) {
  const trigger = host as Host | null
  if (!trigger?.isConnected) return
  const doc = trigger.ownerDocument
  const isolated = trigger.closest('[inert]')
  if (isolated && !isolated.contains(doc.activeElement)) {
    const Observer = doc.defaultView?.MutationObserver
    if (!Observer) return
    const observer = new Observer(() => {
      if (isolated.hasAttribute('inert')) return
      observer.disconnect()
      released()
    })
    observer.observe(isolated, { attributes: true, attributeFilter: ['inert'] })
    return
  }
  if (!doc.activeElement || doc.activeElement === doc.body) trigger.focus()
}
