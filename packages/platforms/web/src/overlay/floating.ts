import type { Point } from '../../../../core/src/geometry/placement'
import type { SyntheticEvent } from 'react'

export function getDocument(node: Element | null | undefined) {
  return node?.ownerDocument ?? (typeof document === 'undefined' ? undefined : document)
}

export function contains(parent?: Element | null, child?: Element | null): boolean {
  if (!parent || !child) return false
  const rootNode = child.getRootNode?.()
  if (parent.contains(child)) return true
  // shadow DOM support
  if (rootNode && isShadowRoot(rootNode)) {
    let next: any = child
    while (next) {
      if (parent === next) return true
      next = next.parentNode || next.host
    }
  }
  return false
}

function isShadowRoot(node: Node): node is ShadowRoot {
  return typeof ShadowRoot !== 'undefined' && node instanceof ShadowRoot
}

export function getTarget(event: Event): EventTarget | null {
  if ('composedPath' in event) {
    return event.composedPath()[0]
  }
  return (event as Event).target
}

export function activeElement(doc: Document | undefined): Element | null {
  let el = doc?.activeElement ?? null
  while (el?.shadowRoot?.activeElement != null) {
    el = el.shadowRoot.activeElement
  }
  return el
}

export function isHTMLElement(value: unknown): value is HTMLElement {
  return typeof HTMLElement !== 'undefined' && value instanceof HTMLElement
}

export function isElement(value: unknown): value is Element {
  if (typeof Element === 'undefined') return false
  const owner = (value as Node | null)?.ownerDocument?.defaultView
  return value instanceof (owner?.Element ?? Element)
}

const TYPEABLE_SELECTOR =
  "input:not([type='hidden']):not([disabled])," +
  "[contenteditable]:not([contenteditable='false']),textarea:not([disabled])"

export function isTypeableElement(element: unknown): boolean {
  return isHTMLElement(element) && element.matches(TYPEABLE_SELECTOR)
}

export function isTypeableCombobox(element: Element | null): boolean {
  if (!element) return false
  return element.getAttribute('role') === 'combobox' && isTypeableElement(element)
}

function getPlatform(): string {
  const uaData = (navigator as any).userAgentData as any
  if (uaData?.platform) return uaData.platform
  return navigator.platform
}

function getUserAgent(): string {
  const uaData = (navigator as any).userAgentData as any
  if (uaData && Array.isArray(uaData.brands)) {
    return uaData.brands.map(({ brand, version }: any) => `${brand}/${version}`).join(' ')
  }
  return navigator.userAgent
}

export function isSafari(): boolean {
  return /apple/i.test(navigator.vendor)
}

export function isMac(): boolean {
  return getPlatform().toLowerCase().startsWith('mac') && !navigator.maxTouchPoints
}

function isJSDOM(): boolean {
  return getUserAgent().includes('jsdom/')
}

export function matchesFocusVisible(element: Element | null): boolean {
  if (!element || isJSDOM()) return true
  try {
    return element.matches(':focus-visible')
  } catch {
    return true
  }
}

export function isMouseLikePointerType(
  pointerType: string | undefined,
  strict?: boolean
): boolean {
  const values: Array<string | undefined> = ['mouse', 'pen']
  if (!strict) {
    values.push('', undefined)
  }
  return values.includes(pointerType)
}

export function clearTimeoutIfSet(timeoutRef: {
  current: number | ReturnType<typeof setTimeout>
}): void {
  if (timeoutRef.current !== -1) {
    clearTimeout(timeoutRef.current)
    timeoutRef.current = -1
  }
}

export function stopEvent(event: Event | SyntheticEvent): void {
  event.preventDefault()
  event.stopPropagation()
}

export function isVirtualClick(event: MouseEvent | PointerEvent): boolean {
  if ((event as any).mozInputSource === 0 && event.isTrusted) return true
  if (isAndroid() && (event as PointerEvent).pointerType) {
    return event.type === 'click' && event.buttons === 1
  }
  return event.detail === 0 && !(event as PointerEvent).pointerType
}

export function isVirtualPointerEvent(event: PointerEvent): boolean {
  if (isJSDOM()) return false
  return (
    (!isAndroid() && event.width === 0 && event.height === 0) ||
    (isAndroid() &&
      event.width === 1 &&
      event.height === 1 &&
      event.pressure === 0 &&
      event.detail === 0 &&
      event.pointerType === 'mouse') ||
    (event.width < 1 &&
      event.height < 1 &&
      event.pressure === 0 &&
      event.detail === 0 &&
      event.pointerType === 'touch')
  )
}

function isAndroid(): boolean {
  const re = /android/i
  return re.test(getPlatform()) || re.test(getUserAgent())
}

// A frame queued in another document must not cancel this menu's focus.
const pending = new WeakMap<Window, number>()
export function enqueueFocus(
  el: HTMLElement,
  options: { preventScroll?: boolean; sync?: boolean } = {}
): void {
  const view = el.ownerDocument.defaultView
  if (!view) return
  const frame = pending.get(view)
  if (frame !== undefined) view.cancelAnimationFrame(frame)
  const focus = () => {
    pending.delete(view)
    el.focus({ preventScroll: options.preventScroll ?? false })
  }
  if (options.sync) focus()
  else pending.set(view, view.requestAnimationFrame(focus))
}

// Only the reference and the popup should receive pointer events while the
// safe polygon owns the pointer. Restore all three hosts when it closes.
export function blockOutsidePointerEvents(
  body: HTMLElement,
  reference: HTMLElement | SVGSVGElement,
  floating: HTMLElement
) {
  body.style.pointerEvents = 'none'
  reference.style.pointerEvents = 'auto'
  floating.style.pointerEvents = 'auto'
  return () => {
    body.style.pointerEvents = ''
    reference.style.pointerEvents = ''
    floating.style.pointerEvents = ''
  }
}

export function observeMouseMove(doc: Document, listener: (event: MouseEvent) => void) {
  doc.addEventListener('mousemove', listener)
  return () => doc.removeEventListener('mousemove', listener)
}

type MouseListener = (event: MouseEvent) => void
export function observeHover(
  reference: HTMLElement,
  floating: HTMLElement | null,
  handlers: {
    open: boolean
    move: boolean
    onScrollMouseLeave: MouseListener
    onReferenceMouseMove: MouseListener
    onReferenceMouseEnter: MouseListener
    onReferenceMouseLeave: MouseListener
    onFloatingMouseEnter: MouseListener
    onFloatingMouseLeave: MouseListener
  }
) {
  const releases: (() => void)[] = []
  function watch(
    target: HTMLElement,
    type: 'mousemove' | 'mouseenter' | 'mouseleave',
    listener: MouseListener
  ) {
    target.addEventListener(type, listener)
    releases.push(() => target.removeEventListener(type, listener))
  }
  if (handlers.open) watch(reference, 'mouseleave', handlers.onScrollMouseLeave)
  if (handlers.move) watch(reference, 'mousemove', handlers.onReferenceMouseMove)
  watch(reference, 'mouseenter', handlers.onReferenceMouseEnter)
  watch(reference, 'mouseleave', handlers.onReferenceMouseLeave)
  if (floating) {
    watch(floating, 'mouseleave', handlers.onScrollMouseLeave)
    watch(floating, 'mouseenter', handlers.onFloatingMouseEnter)
    watch(floating, 'mouseleave', handlers.onFloatingMouseLeave)
  }
  return () => {
    for (const release of releases) release()
  }
}

export function observePopupFocus(
  reference: Element | null,
  onBlur: () => void,
  onModality: (keyboard: boolean) => void
) {
  const win =
    getDocument(reference)?.defaultView ??
    (typeof window === 'undefined' ? undefined : window)
  if (!win) return
  const track = isMacSafari()
  const keyboard = () => onModality(true)
  const pointer = () => onModality(false)
  win.addEventListener('blur', onBlur)
  if (track) {
    win.addEventListener('keydown', keyboard, true)
    win.addEventListener('pointerdown', pointer, true)
  }
  return () => {
    win.removeEventListener('blur', onBlur)
    if (track) {
      win.removeEventListener('keydown', keyboard, true)
      win.removeEventListener('pointerdown', pointer, true)
    }
  }
}

export function isMacSafari() {
  return isMac() && isSafari()
}

export function measurePopup(reference: Element, popup: Element) {
  return {
    refRect: reference.getBoundingClientRect(),
    rect: popup.getBoundingClientRect(),
  }
}

export function observeWheel(
  el: HTMLElement,
  listener: (event: WheelEvent) => void,
  ready: (top: number) => void
) {
  const view = el.ownerDocument.defaultView
  el.addEventListener('wheel', listener)
  const frame = view?.requestAnimationFrame(() => ready(el.scrollTop))
  return () => {
    if (frame !== undefined) view?.cancelAnimationFrame(frame)
    el.removeEventListener('wheel', listener)
  }
}

// Debug geometry belongs to the popup document, including in iframes.
const debugOverlays = new WeakMap<Document, SVGSVGElement>()
const svg = 'http://www.w3.org/2000/svg'

export function debugDrawPolygon(
  doc: Document,
  polygon: Point[],
  trough: Point[],
  cursor: Point,
  anchor: Point
) {
  let overlay = debugOverlays.get(doc)
  if (!overlay) {
    overlay = doc.createElementNS(svg, 'svg')
    overlay.id = '__safe-polygon-debug'
    Object.assign(overlay.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      pointerEvents: 'none',
      zIndex: '999999',
    })
    debugOverlays.set(doc, overlay)
    doc.body.appendChild(overlay)
  }
  overlay.replaceChildren()
  const shape = (
    tag: 'polygon' | 'circle',
    attributes: Record<string, string | number>
  ) => {
    const node = doc.createElementNS(svg, tag)
    for (const key in attributes) node.setAttribute(key, String(attributes[key]))
    overlay.appendChild(node)
  }
  function points(vertices: Point[]) {
    return vertices.map((point) => point.join(',')).join(' ')
  }
  if (trough.length)
    shape('polygon', {
      points: points(trough),
      fill: 'rgba(0,100,255,0.15)',
      stroke: 'rgba(0,100,255,0.6)',
      'stroke-width': 1,
    })
  if (polygon.length)
    shape('polygon', {
      points: points(polygon),
      fill: 'rgba(255,50,50,0.2)',
      stroke: 'rgba(255,50,50,0.8)',
      'stroke-width': 1.5,
    })
  shape('circle', {
    cx: anchor[0],
    cy: anchor[1],
    r: 5,
    fill: 'lime',
    stroke: 'darkgreen',
    'stroke-width': 1.5,
  })
  shape('circle', {
    cx: cursor[0],
    cy: cursor[1],
    r: 4,
    fill: 'yellow',
    stroke: 'orange',
    'stroke-width': 1.5,
  })
}

export function debugClear(doc: Document) {
  debugOverlays.get(doc)?.remove()
  debugOverlays.delete(doc)
}
