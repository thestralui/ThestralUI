import { DocumentMarker } from '@thestralui/web/internal-runtime'
import * as React from 'react'
import { retainGuards } from './retainGuards'

function retain(doc: Document) {
  return retainGuards(doc, (place) => new MutationObserver(place))
}

function FocusGuards(
  props: React.PropsWithChildren<Record<string, unknown>>
): React.ReactNode {
  const marker = React.useRef<HTMLTemplateElement>(null)
  React.useEffect(() => {
    const owner = marker.current?.ownerDocument
    if (owner) return retain(owner)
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
  React.useEffect(() => retain(document), [])
}

const Root = FocusGuards

export {
  FocusGuards,
  //
  Root,
  //
  useFocusGuards,
}
