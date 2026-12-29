import type { ComponentRef, JSX, Ref } from 'react'
import { currentDocument } from '../styling/browserStyles'

type Marker = (props: { ref: Ref<HTMLTemplateElement> }) => JSX.Element
// Keep non-browser declarations independent of the stylesheet implementation.
type Owner = ComponentRef<'template'> extends { ownerDocument: infer Doc } ? Doc : never

function withOwner(marker: Marker & { owner?: typeof currentDocument }) {
  marker.owner = currentDocument
  return marker as Marker & { owner(): Owner | undefined }
}

// A template identifies a position and its owner document without adding a
// layout box, a focusable stop, or an accessibility tree node.
export const DocumentMarker = /* @__PURE__ */ withOwner(({ ref }) => (
  <template ref={ref} />
))
