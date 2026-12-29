export const frameAttributes = {
  className: 't-document-view',
  sandbox: 'allow-same-origin',
  referrerPolicy: 'no-referrer',
} as const

export const frameStyle =
  '.t-document-view{display:block;width:100%;height:100%;min-height:0;border:0}.t-document-view:is(:focus-visible,[data-document-focus]){outline:2px solid var(--outline-color,Highlight);outline-offset:-2px}'

const frameObservers = new WeakMap<
  HTMLIFrameElement['ownerDocument'],
  (frame: HTMLIFrameElement) => () => void
>()

export function observeFrameFocus(frame: HTMLIFrameElement) {
  const owner = frame.ownerDocument
  const existing = frameObservers.get(owner)
  if (existing) return existing(frame)

  const view = owner.defaultView!
  const frames = new Set<HTMLIFrameElement>()
  let focused: HTMLIFrameElement | null = null
  let pending = 0

  function syncFocus() {
    view.cancelAnimationFrame(pending)
    // A focused embedded document may leave every focus pseudo-class on its
    // iframe false, including when its contents have a different origin.
    const active = owner.hasFocus() ? owner.activeElement : null
    const next =
      active instanceof view.HTMLIFrameElement && frames.has(active) ? active : null
    if (focused !== next) {
      focused?.removeAttribute('data-document-focus')
      next?.setAttribute('data-document-focus', '')
      focused = next
    }
    // Direct focus transfers between sibling frames do not refocus their
    // parent. Watch only while such a transfer is possible.
    if (frames.size && active?.tagName === 'IFRAME' && view.length > 1) {
      pending = view.requestAnimationFrame(syncFocus)
    }
  }

  function onWindowBlur() {
    // Firefox assigns the focused iframe after dispatching the parent window's blur.
    queueMicrotask(syncFocus)
  }

  function register(element: HTMLIFrameElement) {
    frames.add(element)
    syncFocus()
    return () => {
      frames.delete(element)
      syncFocus()
      if (!frames.size) {
        view.removeEventListener('blur', onWindowBlur)
        view.removeEventListener('focus', syncFocus, true)
        frameObservers.delete(owner)
      }
    }
  }

  view.addEventListener('blur', onWindowBlur)
  view.addEventListener('focus', syncFocus, true)
  frameObservers.set(owner, register)
  return register(frame)
}

export function scrollToAnchor(
  doc: NonNullable<HTMLIFrameElement['contentDocument']>,
  url: string
) {
  const hash = new URL(url).hash.slice(1)
  if (!hash) {
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0
    return
  }
  let id = hash
  try {
    id = decodeURIComponent(hash)
  } catch {
    // A literal percent sign can be part of the authored anchor ID.
  }
  const anchor = doc.getElementById(id) ?? doc.getElementsByName(id)[0]
  anchor?.scrollIntoView?.({ block: 'start' })
}
