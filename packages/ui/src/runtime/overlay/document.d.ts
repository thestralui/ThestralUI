import type { ComponentRef, FunctionComponent, Ref } from 'react'

type Marker = ComponentRef<'template'>
type CurrentDocument = () => object | undefined
export const DocumentMarker: FunctionComponent<{ ref: Ref<Marker> }> & {
  owner: CurrentDocument
}
export const hooks: { currentDocument: CurrentDocument }
