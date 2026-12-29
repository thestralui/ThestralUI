import type { ComponentRef } from 'react'
import type { Rect } from '../../../../contracts/src/overlay/positioning'

type Host = ComponentRef<'span'>
type Viewport = NonNullable<Host['ownerDocument']['defaultView']>
export function externalAnchor(id: string | undefined): Host | null | undefined
export function readViewport(view: Viewport): {
  height: number
  width: number
  top: number
  left: number
  bottom: number
}
export function isRightToLeft(view: Viewport, trigger: Host | null): boolean
export function readAnchor(
  trigger: Host | null
): ReturnType<ComponentRef<'span'>['getBoundingClientRect']> | undefined
export function readPanelHeight(panel: Host | null): number
export function observePlacement(
  view: Viewport,
  trigger: Host | null,
  panel: Host | null,
  layout: () => void
): () => void
export function placementView(trigger: Host | null, panel: Host | null): Viewport
export function virtualAnchor(
  rect: Partial<Rect>
): ReturnType<ComponentRef<'span'>['getBoundingClientRect']>
export function activeAnchor(anchor: Anchor | null | undefined): boolean
type Anchor = ReturnType<Host['ownerDocument']['querySelector']>
export function hoverAnchor(anchor: Anchor | undefined): boolean
export function returnPopoverFocus(trigger: Host | null, beforeFocus?: () => void): void
