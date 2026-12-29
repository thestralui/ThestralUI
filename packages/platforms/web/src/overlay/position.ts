import { createFrontendViews } from '../environment/component-host'

export function scheduleLayout(callback: () => void) {
  const frame = createFrontendViews('host').requestFrame(callback)
  return () => createFrontendViews('host').cancelFrame(frame)
}

// A portaled trigger and its floating content may belong to different windows.
type PopupAnchor = NonNullable<ReturnType<PopupSize['frame']['querySelector']>>
export function isPopupAnchor(node: unknown): node is PopupAnchor {
  const host = createFrontendViews('host').view()
  if (!host?.Element) return false
  const owner = (node as PopupAnchor | null)?.ownerDocument?.defaultView
  return node instanceof (owner?.Element ?? host.Element)
}

export function isPopupFrame(node: unknown): node is PopupSize['frame'] {
  const host = createFrontendViews('host').view()
  if (!host?.HTMLElement) return false
  const owner = (node as PopupAnchor | null)?.ownerDocument?.defaultView
  return node instanceof (owner?.HTMLElement ?? host.HTMLElement)
}

export function popupChild(floating: PopupSize['frame']): PopupSize['frame'] | undefined {
  const frame = floating.firstChild
  return isPopupFrame(frame) ? frame : undefined
}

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

export type PopupSize = {
  frame: NonNullable<ParentNode['parentElement']>
  maxHeight: string
  maxWidth: string
  appliedWidth?: string
  appliedHeight?: string
}

export function restorePopupSize(previous: PopupSize) {
  const { frame, maxHeight, maxWidth } = previous
  if (frame.style.maxWidth === previous.appliedWidth) frame.style.maxWidth = maxWidth
  if (frame.style.maxHeight === previous.appliedHeight) frame.style.maxHeight = maxHeight
}

export function applyPopupSize(
  resizeState: { current: PopupSize | null },
  frame: PopupSize['frame'],
  availableHeight: number,
  availableWidth: number
) {
  if (resizeState.current?.frame !== frame) {
    const { maxHeight, maxWidth } = frame.style
    resizeState.current = { frame, maxHeight, maxWidth }
  }
  // Read the authored limits without our last write, including class
  // and media rules. Remember inline changes made while the popup is open.
  const saved = resizeState.current
  if (frame.style.maxWidth === saved.appliedWidth) frame.style.maxWidth = saved.maxWidth
  else saved.maxWidth = frame.style.maxWidth
  if (frame.style.maxHeight === saved.appliedHeight)
    frame.style.maxHeight = saved.maxHeight
  else saved.maxHeight = frame.style.maxHeight
  const style = frame.ownerDocument.defaultView?.getComputedStyle(frame)
  const cap = (limit: string | undefined, available: number) => {
    const space = `${Math.max(0, available)}px`
    return limit && limit !== 'none' ? `min(${limit}, ${space})` : space
  }
  const maxWidth = cap(style?.maxWidth, availableWidth)
  const maxHeight = cap(style?.maxHeight, availableHeight)
  Object.assign(frame.style, { maxWidth, maxHeight })
  saved.appliedWidth = frame.style.maxWidth
  saved.appliedHeight = frame.style.maxHeight
}

export function publishPopupSize(
  frame: PopupSize['frame'],
  reference: { width: number; height: number },
  availableWidth: number,
  availableHeight: number
) {
  const { width: anchorWidth, height: anchorHeight } = reference
  function setSize(name: string, value: number) {
    frame.style.setProperty(`--thestralui-popper-${name}`, `${value}px`)
  }
  setSize('available-width', availableWidth)
  setSize('available-height', availableHeight)
  setSize('anchor-width', anchorWidth)
  setSize('anchor-height', anchorHeight)
}
