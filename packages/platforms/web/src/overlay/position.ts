export function observePosition<
  T extends Pick<HTMLDivElement, 'addEventListener' | 'removeEventListener'>,
>(
  floating: NonNullable<ParentNode['parentElement']>,
  update: () => void,
  registerReference: () => (() => void) | undefined,
  getAncestors: () => T[],
  isDomElement: (target: T) => boolean
) {
  // initial position
  update()

  // schedule a second update after layout/scroll events settle (e.g. focus-
  // triggered scrolls that cause flip corrections)
  const view = floating.ownerDocument.defaultView
  let rafId = view?.requestAnimationFrame(() => {
    update()
    rafId = 0
  })

  // Positioning moves the floating node, so only observe the reference's position.
  const releaseReference = registerReference()
  // watch the floating element's SIZE (not position). when content changes
  // while open (e.g. a shared tooltip swapping labels), the floating rect
  // resizes and the computed x/y are stale — without this the bubble sits
  // off-center until some unrelated event triggers an update. ResizeObserver
  // only fires on size changes, and our own position writes are transforms
  // (no layout size change), so this cannot loop like watching the rect would.
  let sizeObserver: { disconnect(): void } | undefined
  if (view?.ResizeObserver) {
    let lastSize: DOMRectReadOnly | undefined
    const observer = new view.ResizeObserver((entries) => {
      const size = entries.at(-1)?.contentRect
      if (!size) return
      const changed =
        lastSize && (size.width !== lastSize.width || size.height !== lastSize.height)
      lastSize = size
      if (changed) update()
    })
    observer.observe(floating)
    sizeObserver = observer
  }

  const ancestors = new Set(getAncestors())
  for (const node of ancestors) node.addEventListener('scroll', update, { passive: true })
  // Floating UI returns both owner windows and their visual viewports,
  // including those across an iframe boundary. Resize does not bubble.
  for (const node of ancestors) {
    if (!isDomElement(node)) node.addEventListener('resize', update)
  }

  return () => {
    if (rafId) view?.cancelAnimationFrame(rafId)
    releaseReference?.()
    sizeObserver?.disconnect()
    for (const node of ancestors) node.removeEventListener('scroll', update)
    for (const node of ancestors) {
      if (!isDomElement(node)) node.removeEventListener('resize', update)
    }
  }
}
