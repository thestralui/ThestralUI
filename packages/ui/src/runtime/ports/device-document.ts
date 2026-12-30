import type { ComponentProps, ComponentType, ReactElement } from 'react'
import type { DocumentHost } from '@thestralui/contracts/rendering/document'

export let renderDocument: (
  Host: ComponentType<Record<string, unknown>>,
  props: ComponentProps<DocumentHost>,
  height: number
) => ReactElement

export function bindDeviceDocument(host: { renderDocument: typeof renderDocument }) {
  ;({ renderDocument } = host)
}
