export function observeChart(
  element: unknown,
  setWidth: (width: number) => void,
  setFontSize: (size: number) => void
) {
  if (!element || typeof element !== 'object' || !('ownerDocument' in element)) return
  const owner = (element as React.ComponentRef<'div'>).ownerDocument.defaultView
  if (!owner || !(element instanceof owner.HTMLDivElement)) return
  const view = element.ownerDocument.defaultView
  if (!view) return
  const measure = () => {
    const next = element.getBoundingClientRect().width
    if (next > 0) setWidth(next)
    const size = parseFloat(view.getComputedStyle(element).fontSize)
    if (size > 0) setFontSize(size)
  }
  measure()
  if (typeof view.ResizeObserver === 'undefined') return
  const observer = new view.ResizeObserver(measure)
  observer.observe(element)
  return () => observer.disconnect()
}

export function hasChartFocus(element: unknown) {
  return (
    element != null &&
    typeof element === 'object' &&
    'ownerDocument' in element &&
    element === (element.ownerDocument as { activeElement: unknown }).activeElement
  )
}

export function chartOffset(
  node: { getBoundingClientRect(): { left: number } },
  clientX: number
) {
  return clientX - node.getBoundingClientRect().left
}
