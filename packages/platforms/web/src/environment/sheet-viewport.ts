import { ThestralUIProvider as renderer } from './component-host'
import { DocumentMarker } from '../rendering/document-marker'
import { viewport } from './viewport'

/**
 * Web (mobile-browser) viewport helpers for the Sheet's keyboard handling.
 *
 * On real iOS Safari (verified on-device, iOS 26) the soft keyboard shrinks
 * BOTH `window.visualViewport.height` AND `window.innerHeight` — neither is the
 * stable layout viewport. Measured during a keyboard open: visualViewport
 * 714 -> 404, innerHeight 714 -> 561 (it wobbles), but
 * `document.documentElement.clientHeight` holds rock-steady at 714 the whole
 * time (open, mid-keyboard, and close). So clientHeight IS the stable layout
 * viewport, and we derive everything from it:
 *   - keyboard resize height = clientHeight - visualViewport.height (stays
 *     correct even as innerHeight drifts), so keyboard detection is stable.
 *   - keyboard bottom inset = clientHeight - (visualViewport.offsetTop +
 *     visualViewport.height), so Safari's focus pan doesn't over-lift the sheet.
 *   - the sheet's fit-mode position math reads clientHeight, so it never
 *     re-measures against a shrunk value; the frame can translate with the
 *     keyboard while keeping its natural fit height.
 */

// ignore small viewport changes (URL bar collapse, accessory bars) so they
// don't read as a full keyboard. a real soft keyboard is well above this.
export const MIN_KEYBOARD_HEIGHT = 80

export function isEditableElement(el: Element | null): boolean {
  return !!(
    el &&
    (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) ||
      (el as HTMLElement).isContentEditable)
  )
}

/**
 * The stable layout-viewport height. document.documentElement.clientHeight is
 * unaffected by the soft keyboard on iOS Safari (unlike innerHeight /
 * visualViewport), so it stays constant while the keyboard animates in/out.
 */
export function getStableLayoutViewportHeight(): number {
  const view = renderer.view()
  if (!view) return 0
  const ch = DocumentMarker.owner()?.documentElement?.clientHeight || 0
  if (ch > 0) return ch
  // fallback when clientHeight is unavailable (SSR / detached): best effort
  return Math.max(view.innerHeight || 0, view.visualViewport?.height || 0)
}

/**
 * the largest the visible viewport can ever become on this device.
 *
 * iOS Safari grows the visible area as its top/bottom chrome (URL bar, toolbar,
 * the dynamic bottom safe area) retracts on scroll, so the current layout
 * viewport — document.documentElement.clientHeight — is not an upper bound: the
 * chrome can collapse and reveal area BELOW it. A sheet whose hidden/below-fold
 * region is sized against the current viewport then peeks back into view as the
 * page scrolls and Safari reveals more.
 *
 * So we track a session high-water mark across every measured viewport signal,
 * floored at the device screen height, so we never under-shoot even before any
 * chrome collapse has been observed. Used to push hidden/minimized sheet content
 * fully past the maximum the viewport could ever expose.
 */
export function trackSheetViewport(report?: (height: number) => void) {
  const owner = renderer.view()
  if (!owner) return () => {}
  const root = owner.document?.documentElement ?? DocumentMarker.owner()?.documentElement
  const state = viewport(owner)
  const sheet = state.sheet
  let previous: number | undefined
  const update = () => {
    const height = root?.clientHeight || 0
    const inner = owner.innerHeight || 0
    const visual = owner.visualViewport?.height || 0
    const stable = height || Math.max(inner, visual)
    sheet.visible = Math.max(height, inner)
    sheet.peak = Math.max(sheet.peak, sheet.visible, visual, owner.screen?.height || 0)
    if (stable !== previous) {
      previous = stable
      report?.(stable)
    }
  }
  sheet.mounted++
  update()
  const dispose = state.subscribe(update, true)
  return () => {
    sheet.mounted--
    dispose()
  }
}

export function getMaxViewportHeight(): number {
  const view = renderer.view()
  if (!view) return 0
  const sheet = viewport(view).sheet
  return sheet.mounted
    ? sheet.peak
    : Math.max(
        sheet.peak,
        view.screen?.height || 0,
        view.innerHeight || 0,
        view.visualViewport?.height || 0
      )
}

// Closed sheets can read the last resize without forcing layout.
export function getVisibleViewportHeight(): number {
  const view = renderer.view()
  return view ? viewport(view).sheet.visible : 0
}

function getViewportInset(offsetTop: number): number {
  const viewport = renderer.view()?.visualViewport
  return viewport
    ? Math.max(
        0,
        Math.round(getStableLayoutViewportHeight() - (viewport.height + offsetTop))
      )
    : 0
}

export function getWebKeyboardResizeHeight(): number {
  return getViewportInset(0)
}

export function getWebVisualViewportOffsetTop(): number {
  return Math.max(0, Math.round(renderer.view()?.visualViewport?.offsetTop || 0))
}

/**
 * bottom layout inset hidden below the visual viewport. When Safari pans the
 * visual viewport during focus, offsetTop reduces the bottom-hidden area.
 */
export function getWebKeyboardBottomInset(): number {
  return getViewportInset(getWebVisualViewportOffsetTop())
}

export function dismissEditable() {
  const active = DocumentMarker.owner()?.activeElement as NonNullable<
    ParentNode['parentElement']
  > | null
  if (isEditableElement(active)) active?.blur?.()
}

export function observeSheetKeyboard(update: (editable: boolean) => void) {
  const view = renderer.view()
  const vv = view?.visualViewport
  if (!view || !vv) return
  const notify = () => update(isEditableElement(DocumentMarker.owner()!.activeElement))
  // Safari pans the visual viewport during focus even after its height has settled.
  vv.addEventListener('resize', notify)
  vv.addEventListener('scroll', notify)
  view.addEventListener('focusin', notify)
  view.addEventListener('focusout', notify)
  notify()
  return () => {
    vv.removeEventListener('resize', notify)
    vv.removeEventListener('scroll', notify)
    view.removeEventListener('focusin', notify)
    view.removeEventListener('focusout', notify)
  }
}

export function observeFocusedInput(schedule: () => void) {
  const view = renderer.view()
  view?.addEventListener('focusin', schedule)
  view?.visualViewport?.addEventListener('resize', schedule)
  return () => {
    view?.removeEventListener('focusin', schedule)
    view?.visualViewport?.removeEventListener('resize', schedule)
  }
}

export function revealFocusedInput(host: unknown, occludedHeight: number) {
  const node = host as SheetScroller | undefined
  const active = node?.ownerDocument.activeElement
  if (!node || !active || !isEditableElement(active) || !node.contains(active)) return
  const activeRect = active.getBoundingClientRect()
  const nodeRect = node.getBoundingClientRect()
  const top = node.scrollTop
  const max = Math.max(0, node.scrollHeight - node.clientHeight)
  const keyboardHeight = Math.max(occludedHeight, getWebKeyboardBottomInset())
  if (keyboardHeight <= 0) return

  const margin = 12
  const keyboardTop = getStableLayoutViewportHeight() - keyboardHeight
  const visibleTop = nodeRect.top + margin
  const visibleBottom = Math.min(nodeRect.bottom, keyboardTop) - margin
  let next = top
  if (activeRect.bottom > visibleBottom) {
    next += Math.ceil(activeRect.bottom - visibleBottom)
  } else if (activeRect.top < visibleTop) {
    next -= Math.ceil(visibleTop - activeRect.top)
  }

  next = Math.max(0, Math.min(max, next))
  if (next === top) return
  node.scrollTop = next
  return next
}

export function suspendSheetSelection() {
  const doc = DocumentMarker.owner()!
  const style = doc.createElement('style')
  style.textContent =
    ':root * { user-select: none !important; -webkit-user-select: none !important; }'
  doc.head.appendChild(style)
  return () => style.remove()
}

export function sheetEscapeTarget(host: unknown): {
  doc: React.ComponentRef<'span'>['ownerDocument']
  listen(escape: (event: KeyboardEvent) => void): () => void
} {
  const doc = (host as ParentNode | null)?.ownerDocument ?? DocumentMarker.owner()!
  const view = doc.defaultView
  return {
    doc,
    listen(escape: (event: KeyboardEvent) => void) {
      view?.addEventListener('keydown', escape)
      return () => view?.removeEventListener('keydown', escape)
    },
  }
}

type SheetScroller = NonNullable<ParentNode['parentElement']>

export function sheetScrollEvent(node: SheetScroller, y: number) {
  return {
    nativeEvent: {
      contentOffset: { x: node.scrollLeft, y },
      contentSize: { height: node.scrollHeight, width: node.scrollWidth },
      layoutMeasurement: { height: node.offsetHeight, width: node.offsetWidth },
    },
    timeStamp: Date.now(),
  }
}

export function sheetContains(host: SheetScroller, target: unknown) {
  return host.contains(target as ReturnType<SheetScroller['getRootNode']>)
}
