import type { ComponentRef, JSX, Ref } from 'react'
import { withDocumentOwner } from '../styling/browserStyles'

type Marker = (props: { ref: Ref<HTMLTemplateElement> }) => JSX.Element
// Keep non-browser declarations independent of the stylesheet implementation.
type Owner = ComponentRef<'template'> extends { ownerDocument: infer Doc } ? Doc : never

// A template identifies a position and its owner document without adding a
// layout box, a focusable stop, or an accessibility tree node.
export const DocumentMarker: Marker & { owner(): Owner | undefined } =
  /* @__PURE__ */ withDocumentOwner<Marker>(({ ref }) => <template ref={ref} />)
