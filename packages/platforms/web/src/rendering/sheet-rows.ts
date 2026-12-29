// Avoid moving focus behind the bottom edge during a partial detent. Observe
// actual rows so resizing, scrolling and an animated drag all update the
// accessible subtree without overwriting inert set by the application.
export function observeSheetRows(frame: Element) {
  const Observer = frame.ownerDocument?.defaultView?.IntersectionObserver
  if (!Observer || !('children' in frame)) return () => {}
  const hidden = new Set<Element>()
  function restore(row: Element) {
    if (hidden.delete(row)) row.removeAttribute('inert')
  }
  let active = true
  const observer = new Observer(
    (entries) => {
      if (!active) return
      for (const { target, rootBounds, boundingClientRect } of entries) {
        if (!frame.contains(target)) continue
        const covered =
          rootBounds &&
          boundingClientRect.height > 0 &&
          boundingClientRect.top >= rootBounds.bottom
        if (!covered) restore(target)
        else if (!target.hasAttribute('inert')) {
          target.setAttribute('inert', '')
          hidden.add(target)
        }
      }
    },
    // Edge contact counts as an intersection even when no pixels are visible.
    { root: frame, threshold: [0, Number.EPSILON] }
  )
  // A single visible wrapper can contain both visible and covered rows.
  // Track nested content, including complete lists inserted after opening.
  function observe(row: Element) {
    observer.observe(row)
  }
  function release(row: Element) {
    observer.unobserve(row)
    restore(row)
  }
  function visit(node: Node, apply: (row: Element) => void) {
    if (node.nodeType !== 1) return
    const row = node as Element
    apply(row)
    row.querySelectorAll('*').forEach(apply)
  }
  frame.querySelectorAll('*').forEach(observe)
  const changes = new MutationObserver((records) => {
    for (const { addedNodes, removedNodes } of records) {
      removedNodes.forEach((node) => visit(node, release))
      addedNodes.forEach((node) => visit(node, observe))
    }
  })
  changes.observe(frame, { childList: true, subtree: true })
  return () => {
    active = false
    changes.disconnect()
    observer.disconnect()
    hidden.forEach(restore)
  }
}
