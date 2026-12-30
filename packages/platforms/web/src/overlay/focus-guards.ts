// Independent bundles in the same document must share both the nodes and
// their lifetime. A portal in a different document needs its own pair.
const guardKey = Symbol.for('thestralui.focusGuards')
type GuardDocument = HTMLTemplateElement['ownerDocument'] & {
  [guardKey]?: { owners: number; dispose(): void }
}

export function retainGuards(
  current: () => GuardDocument | undefined,
  marker?: HTMLTemplateElement
) {
  const doc: GuardDocument | undefined = marker?.ownerDocument ?? current()
  if (!doc) return
  const view = doc.defaultView
  if (!view) return
  if (!doc[guardKey]) {
    const body = doc.body
    const first = createFocusGuard(doc)
    const last = createFocusGuard(doc)
    const place = () => {
      if (body.firstElementChild !== first) body.prepend(first)
      if (body.lastElementChild !== last) body.append(last)
    }
    place()
    const observer = new view.MutationObserver(place)
    observer.observe(body, { childList: true })
    doc[guardKey] = {
      owners: 0,
      dispose() {
        observer.disconnect()
        first.remove()
        last.remove()
        delete doc[guardKey]
      },
    }
  }
  const guards = doc[guardKey]
  guards.owners++
  return () => {
    if (--guards.owners === 0) guards.dispose()
  }
}

function createFocusGuard(doc: GuardDocument) {
  const element = doc.createElement('span')
  element.setAttribute('data-thestralui-focus-guard', '')
  element.tabIndex = 0
  element.style.cssText =
    'outline: none; opacity: 0; position: fixed; pointer-events: none'
  return element
}
