import { DocumentMarker, getCurrentDocument } from '../../runtime/overlay/document'
import * as React from 'react'
import { retainGuards } from '../../runtime/overlay/guards'

function FocusGuards(
  props: React.PropsWithChildren<Record<string, unknown>>
): React.ReactNode {
  const marker = React.useRef<React.ComponentRef<typeof DocumentMarker>>(null)
  React.useEffect(() => {
    const owner = marker.current && getCurrentDocument(marker.current)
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
  React.useEffect(() => {
    const owner = getCurrentDocument()
    if (owner) return retainGuards(owner)
  }, [])
}

const Root = FocusGuards

export { FocusGuards, Root, useFocusGuards }
