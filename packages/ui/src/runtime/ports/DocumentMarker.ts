import type { JSX, Ref } from 'react'

export let DocumentMarker: (props: { ref: Ref<unknown> }) => JSX.Element

export function bindDocumentMarker(host: { DocumentMarker: typeof DocumentMarker }) {
  ;({ DocumentMarker } = host)
}
