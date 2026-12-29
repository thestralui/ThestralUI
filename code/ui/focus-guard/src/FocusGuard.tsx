import { DocumentMarker } from '@thestralui/web/internal-runtime'
import * as React from 'react'
import { retainGuards } from './retainGuards'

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

const Root = FocusGuards

export {
  FocusGuards,
  //
  Root,
  //
  useFocusGuards,
}
