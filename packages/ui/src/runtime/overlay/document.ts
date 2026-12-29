import type { ComponentRef, FunctionComponent, Ref } from 'react'

type Marker = ComponentRef<'template'>
type CurrentDocument = () => object | undefined

export let DocumentMarker: FunctionComponent<{ ref: Ref<Marker> }> & {
  owner: CurrentDocument
}

export function bindRuntimeOverlayDocument(host: {
  DocumentMarker: typeof DocumentMarker
}) {
  ;({ DocumentMarker } = host)
}
