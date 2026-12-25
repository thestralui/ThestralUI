// Avoid moving focus behind the bottom edge during a partial detent. Observe
// actual rows so resizing, scrolling and an animated drag all update the
// accessible subtree without overwriting inert set by the application.
export function observeSheetRows(frame: Element) {
  const hidden = new Set<Element>()
  function restore(row: Element) {
    if (hidden.delete(row)) row.removeAttribute('inert')
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, rootBounds, boundingClientRect, isIntersecting } of entries) {
        const covered =
          !isIntersecting &&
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
    { root: frame }
  )
  for (const child of Array.from(frame.children)) observer.observe(child)
  const changes = new MutationObserver((records) => {
    for (const { addedNodes, removedNodes } of records) {
      removedNodes.forEach((node) => {
        if (node.nodeType !== 1) return
        observer.unobserve(node as Element)
        restore(node as Element)
      })
      addedNodes.forEach((node) => {
        if (node.nodeType === 1) observer.observe(node as Element)
      })
    }
  })
  changes.observe(frame, { childList: true })
  return () => {
    changes.disconnect()
    observer.disconnect()
    hidden.forEach(restore)
  }
}
