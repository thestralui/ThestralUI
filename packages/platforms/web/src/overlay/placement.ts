type Host = NonNullable<ParentNode['parentElement']>
type Viewport = NonNullable<Host['ownerDocument']['defaultView']>
export function externalAnchor(
  doc: Host['ownerDocument'],
  id: string | undefined
): Host | null | undefined {
  if (!id) return null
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
