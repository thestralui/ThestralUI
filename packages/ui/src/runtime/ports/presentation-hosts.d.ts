import type { RefObject } from 'react'

type Presentation = 'Sheet' | 'Popover' | 'Dialog'
export function createPresentationHosts<Host>(
  nativeControlView: (name: Presentation) => Host
): Record<Lowercase<Presentation>, { Host: Host; name: Presentation }>
export function useAnchorTag(
  open: boolean | undefined,
  needsAnchor: boolean,
  anchorRef: RefObject<unknown> | null | undefined,
  children: unknown,
  readTag: (source: unknown) => number | undefined | null
): number | null | undefined
