import type { ComponentRef } from 'react'
import type { Rect } from '@thestralui/contracts/overlay/positioning'

type Host = ComponentRef<'span'>
type Viewport = NonNullable<Host['ownerDocument']['defaultView']>

export let externalAnchor: (id: string | undefined) => Host | null | undefined

export let readViewport: (view: Viewport) => {
  height: number
  width: number
  top: number
  left: number
  bottom: number
}

export let isRightToLeft: (view: Viewport, trigger: Host | null) => boolean

export let readAnchor: (
  trigger: Host | null
) => ReturnType<ComponentRef<'span'>['getBoundingClientRect']> | undefined

export let readPanelHeight: (panel: Host | null) => number

export let observePlacement: (
  view: Viewport,
  trigger: Host | null,
  panel: Host | null,
  layout: () => void
) => () => void

export let placementView: (trigger: Host | null, panel: Host | null) => Viewport

export let virtualAnchor: (
  rect: Partial<Rect>
) => ReturnType<ComponentRef<'span'>['getBoundingClientRect']>

export let activeAnchor: (anchor: Anchor | null | undefined) => boolean

type Anchor = ReturnType<Host['ownerDocument']['querySelector']>

export let hoverAnchor: (anchor: Anchor | undefined) => boolean

export let returnPopoverFocus: (trigger: Host | null, beforeFocus?: () => void) => void

export function bindPlacement(host: {
  externalAnchor: typeof externalAnchor
  readViewport: typeof readViewport
  isRightToLeft: typeof isRightToLeft
  readAnchor: typeof readAnchor
  readPanelHeight: typeof readPanelHeight
  observePlacement: typeof observePlacement
  placementView: typeof placementView
  virtualAnchor: typeof virtualAnchor
  activeAnchor: typeof activeAnchor
  hoverAnchor: typeof hoverAnchor
  returnPopoverFocus: typeof returnPopoverFocus
}) {
  ;({
    externalAnchor,
    readViewport,
    isRightToLeft,
    readAnchor,
    readPanelHeight,
    observePlacement,
    placementView,
    virtualAnchor,
    activeAnchor,
    hoverAnchor,
    returnPopoverFocus,
  } = host)
}
