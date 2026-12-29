type RailHost = ResizeObserverEntry['target']

// A recycler can detach and reattach the same cell before layout runs.
// Report its most recent height immediately and ignore stale records.
export function createCellObserver(
  first: HTMLDivElement,
  measure: (cell: object, height?: number) => void
): ((cell: HTMLDivElement) => () => void) | undefined {
  const Observer = first.ownerDocument.defaultView?.ResizeObserver
  if (!Observer) return
  const cells = new WeakMap<object, { active: boolean; height?: number }>()
  const observer = new Observer((entries) => {
    for (const entry of entries) {
      const saved = cells.get(entry.target)
      if (!saved?.active) continue
      saved.height = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height
      measure(entry.target, saved.height)
    }
  })
  return (cell) => {
    const saved = cells.get(cell) ?? { active: true }
    cells.set(cell, saved)
    saved.active = true
    if (saved.height !== undefined) measure(cell, saved.height)
    observer.observe(cell, { box: 'border-box' })
    return () => {
      saved.active = false
      observer.unobserve(cell)
      measure(cell)
    }
  }
}

export function observeRail(
  node: RailHost,
  report: (offset: number, range: number) => void
): () => void {
  const update = () =>
    report(Math.abs(node.scrollLeft), node.scrollWidth - node.clientWidth)
  update()
  node.addEventListener('scroll', update, { passive: true })
  const Observer = node.ownerDocument.defaultView?.ResizeObserver
  const observer = Observer && new Observer(update)
  observer?.observe(node)
  if (node.firstElementChild) observer?.observe(node.firstElementChild)
  return () => {
    node.removeEventListener('scroll', update)
    observer?.disconnect()
  }
}

export function scrollRail(node: RailHost, pages: number, reduceMotion: boolean) {
  node.scrollBy({
    left: pages * node.clientWidth,
    behavior: reduceMotion ? 'instant' : 'smooth',
  })
}

// Elastic overscroll can put the viewport above its first row.
export function atScrollStart(node: { scrollTop: number }): boolean {
  return node.scrollTop <= 0
}
