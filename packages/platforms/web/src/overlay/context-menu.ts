import { DocumentMarker } from '../rendering/document-marker'

type Host = NonNullable<ParentNode['parentElement']>

export function contextAnchor(host: unknown, point: { x: number; y: number } | null) {
  const trigger = host as Host | null
  // Programmatic opening uses the trigger's viewport coordinates directly.
  if (!point && trigger?.getBoundingClientRect) return trigger.getBoundingClientRect()
  const doc = DocumentMarker.owner()!
  const view = doc.defaultView!
  const scrollX = view.scrollX || doc.documentElement.scrollLeft
  const scrollY = view.scrollY || doc.documentElement.scrollTop
  return view.DOMRect.fromRect({
    width: 0,
    height: 0,
    x: (point?.x ?? 0) - scrollX,
    y: (point?.y ?? 0) - scrollY,
  })
}

export function contextPointer(event: unknown) {
  const view = DocumentMarker.owner()?.defaultView
  return (
    !!view && (event instanceof view.MouseEvent || event instanceof view.PointerEvent)
  )
}

export function restoreContextTrigger(host: unknown) {
  const trigger = host as Host | null
  if (!trigger?.isConnected) return
  const doc = trigger.ownerDocument
  if (!doc.activeElement || doc.activeElement === doc.body) trigger.focus()
}
