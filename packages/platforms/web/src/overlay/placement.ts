import { DocumentMarker } from '../rendering/document-marker'
type Host = NonNullable<ParentNode['parentElement']>
type Viewport = NonNullable<Host['ownerDocument']['defaultView']>
export function externalAnchor(id: string | undefined): Host | null | undefined {
  const doc = DocumentMarker.owner()
  if (!id || !doc) return null
  return (
    doc.getElementById(id) ??
    Array.from(doc.querySelectorAll<Host>('[data-testid]')).find(
      (node) => node.dataset.testid === id
    )
  )
}

export function readViewport(view: Viewport) {
  const viewport = view.visualViewport
  const height = viewport?.height || view.innerHeight
  const width = viewport?.width || view.innerWidth
  const top = viewport?.offsetTop || 0
  const left = viewport?.offsetLeft || 0

  return {
    height,
    width,
    top,
    left,
    bottom: Math.max(0, view.innerHeight - height - top),
  }
}
export function isRightToLeft(view: Viewport, trigger: Host | null) {
  return (
    view.getComputedStyle(trigger ?? view.document.documentElement).direction === 'rtl'
  )
}
export function readAnchor(trigger: Host | null) {
  return trigger?.getBoundingClientRect()
}
export function readPanelHeight(panel: Host | null) {
  return panel?.offsetHeight || 0
}
export function observePlacement(
  view: Viewport,
  trigger: Host | null,
  panel: Host | null,
  layout: () => void
) {
  layout()
  const observer = view.ResizeObserver ? new view.ResizeObserver(layout) : undefined
  if (panel) observer?.observe(panel)
  if (trigger) observer?.observe(trigger)
  view.addEventListener('resize', layout)
  view.addEventListener('scroll', layout, true)
  view.visualViewport?.addEventListener('resize', layout)
  view.visualViewport?.addEventListener('scroll', layout)
  return () => {
    observer?.disconnect()
    view.removeEventListener('resize', layout)
    view.removeEventListener('scroll', layout, true)
    view.visualViewport?.removeEventListener('resize', layout)
    view.visualViewport?.removeEventListener('scroll', layout)
  }
}

export function placementView(trigger: Host | null, panel: Host | null): Viewport {
  return (
    trigger?.ownerDocument.defaultView ??
    panel?.ownerDocument.defaultView ??
    DocumentMarker.owner()!.defaultView!
  )
}

export function virtualAnchor(rect: DOMRectInit) {
  return placementView(null, null).DOMRect.fromRect(rect)
}

export function activeAnchor(anchor: Anchor | null | undefined) {
  return anchor?.ownerDocument.activeElement === anchor
}

type Anchor = ReturnType<Host['ownerDocument']['querySelector']>

export function hoverAnchor(anchor: Anchor | undefined) {
  return !!anchor?.isConnected && !anchor.matches(':disabled,[aria-disabled=true]')
}

export function returnPopoverFocus(trigger: Host | null, beforeFocus?: () => void) {
  if (!trigger?.isConnected) return
  if (beforeFocus) {
    beforeFocus()
    trigger.focus({ preventScroll: true })
  } else if (trigger.closest?.('[inert]')) {
    queueMicrotask(() => {
      if (
        trigger.isConnected &&
        trigger.ownerDocument.activeElement === trigger.ownerDocument.body
      )
        trigger.focus()
    })
  } else trigger.focus()
}
