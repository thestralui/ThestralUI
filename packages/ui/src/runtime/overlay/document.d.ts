import type { ComponentRef, FunctionComponent, Ref } from 'react'

type Marker = ComponentRef<'template'>
type Owner = Marker['ownerDocument']
export const DocumentMarker: FunctionComponent<{ ref: Ref<Marker> }>
export function getCurrentDocument(
  node?: { ownerDocument: Owner } | null
): Owner | undefined
