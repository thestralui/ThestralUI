import { DocumentMarker } from '../rendering/document-marker'
import { perDocument } from '../styling/browserStyles'

const directionState = /* @__PURE__ */ perDocument(() => ({
  listeners: new Set<() => void>(),
  observer: undefined as MutationObserver | undefined,
}))

export function observeDocumentDirection(notify: () => void) {
  const page = DocumentMarker.owner()
  const Observer = page?.defaultView?.MutationObserver
  if (!page || !Observer) return () => {}
  const state = directionState()
  if (!state.observer) {
    state.observer = new Observer(() => {
      for (const listener of state.listeners) listener()
    })
    state.observer.observe(page.documentElement, { attributeFilter: ['dir'] })
  }
  state.listeners.add(notify)
  return () => {
    state.listeners.delete(notify)
    if (!state.listeners.size) {
      state.observer?.disconnect()
      state.observer = undefined
    }
  }
}

export function documentDirection(): 'rtl' | 'ltr' {
  return DocumentMarker.owner()?.documentElement.dir === 'rtl' ? 'rtl' : 'ltr'
}

export function elementDirection(node: unknown) {
  if (!node || typeof node !== 'object' || !('ownerDocument' in node)) return
  const view = (node as HTMLDivElement).ownerDocument?.defaultView
  if (!view || !(node instanceof view.HTMLElement)) return
  const dir =
    view.getComputedStyle(node).direction || node.closest('[dir]')?.getAttribute('dir')
  return dir === 'rtl' ? 'rtl' : 'ltr'
}
