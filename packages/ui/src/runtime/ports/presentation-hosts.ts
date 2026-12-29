import type { RefObject } from 'react'

type Presentation = 'Sheet' | 'Popover' | 'Dialog'

export let createPresentationHosts: <Host>(
  nativeControlView: (name: Presentation) => Host
) => Record<Lowercase<Presentation>, { Host: Host; name: Presentation }>

export let useAnchorTag: (
  open: boolean | undefined,
  needsAnchor: boolean,
  anchorRef: RefObject<unknown> | null | undefined,
  children: unknown,
  readTag: (source: unknown) => number | undefined | null
) => number | null | undefined

export function bindPresentationHosts(host: {
  createPresentationHosts: typeof createPresentationHosts
  useAnchorTag: typeof useAnchorTag
}) {
  ;({ createPresentationHosts, useAnchorTag } = host)
}
