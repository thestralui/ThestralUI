import { DocumentMarker } from '@thestralui/web/internal-runtime'
import * as React from 'react'

// Independent bundles in the same document must share both the nodes and
// their lifetime. A portal in a different document needs its own pair.
const guardKey = Symbol.for('@thestralui/focus-guard')
type GuardDocument = Document & {
  [guardKey]?: { owners: number; dispose(): void }
}

function FocusGuards(
  props: React.PropsWithChildren<Record<string, unknown>>
): React.ReactNode {
  const marker = React.useRef<HTMLTemplateElement>(null)
  React.useEffect(() => {
    const owner = marker.current?.ownerDocument
    if (owner) return retainGuards(owner)
  }, [])
  return (
    <>
      <DocumentMarker ref={marker} />
      {props.children}
    </>
  )
}

/**
 * Injects a pair of focus guards at the edges of the whole DOM tree
 * to ensure `focusin` & `focusout` events can be caught consistently.
 */
function useFocusGuards() {
  React.useEffect(() => retainGuards(document), [])
}

function retainGuards(doc: GuardDocument) {
  if (!doc[guardKey]) {
    const body = doc.body
    const first = createFocusGuard(doc)
    const last = createFocusGuard(doc)
    const place = () => {
      if (body.firstElementChild !== first) body.prepend(first)
      if (body.lastElementChild !== last) body.append(last)
    }
    place()
    const observer = new MutationObserver(place)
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

function createFocusGuard(doc: Document) {
  const element = doc.createElement('span')
  element.setAttribute('data-thestralui-focus-guard', '')
  element.tabIndex = 0
  element.style.cssText =
    'outline: none; opacity: 0; position: fixed; pointer-events: none'
  return element
}

const Root = FocusGuards

export {
  FocusGuards,
  //
  Root,
  //
  useFocusGuards,
}
