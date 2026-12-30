import type { Context, HTMLProps, MouseEvent, RefObject, SyntheticEvent } from 'react'
import type {
  PositionOptions,
  OffsetOptions,
  ShiftOptions,
  Rect,
  Side,
  Positioning,
} from '@thestralui/contracts/overlay/positioning'

import { PopupTriggerMap as TriggerMap } from './PopupTriggerMap'
import type {
  Anchor,
  Delay,
  FloatingInteractionContext,
  Host,
  Targets,
} from './interaction-types'

export type {
  Delay,
  FloatingInteractionContext,
  OpenChangeReason,
} from './interaction-types'
export { createFloatingEvents } from './createFloatingEvents'
// A caller can supply any trigger collection implementing these operations.
export type PopupTriggerMap = Pick<TriggerMap, keyof TriggerMap>
export const PopupTriggerMap: new () => PopupTriggerMap = TriggerMap
export { useRole } from './useRole'
export { useInteractions } from './useInteractions'
export { useDelayGroup, useDelayGroupContext, FloatingDelayGroup } from './useDelayGroup'

export interface UseHoverProps {
  enabled?: boolean
  delay?: Delay
  restMs?: number
  move?: boolean
  handleClose?: ReturnType<typeof safePolygon> | null
  mouseOnly?: boolean
}
export type ReferenceType =
  | Anchor
  | { getBoundingClientRect(): Rect; contextElement?: Anchor }
export type UseFloatingOptions = PositionOptions & {
  open?: boolean
  middleware?: Middleware[]
  elements?: { reference?: ReferenceType | null; floating?: Host | null }
  whileElementsMounted?(
    reference: ReferenceType,
    floating: Host,
    update: () => void
  ): () => void
}

export let useFloatingRaw: (props?: UseFloatingOptions) => ReturnType<
  Positioning<ReferenceType>['useFloating']
> & {
  refs: { reference: RefObject<ReferenceType | null>; floating: RefObject<Host | null> }
}

export let FloatingOverrideContext: Context<typeof useFloatingRaw | null>

export let safePolygon: (options?: {
  requireIntent?: boolean
  buffer?: number
  blockPointerEvents?: boolean
  __debug?: boolean
}) => (context: {
  x: number
  y: number
  placement: string
  elements: Targets
  onClose(): void
  tree?: unknown
  leave?: boolean
}) => (event: MouseEvent['nativeEvent']) => void

type InteractionProps = { reference?: HTMLProps<Anchor>; floating?: HTMLProps<Host> }

export let useHover: (
  context: FloatingInteractionContext,
  props?: UseHoverProps
) => InteractionProps

export let useFocus: (
  context: FloatingInteractionContext,
  props?: { enabled?: boolean; visibleOnly?: boolean }
) => InteractionProps

export type SideObject = Record<Side, number>
type MiddlewareResult = { x?: number; y?: number; reset?: boolean | { rects: boolean } }
export type Middleware = {
  name: string
  options?: unknown
  fn(state: {
    rects: { reference: Rect; floating: Rect }
    elements: { reference: ReferenceType; floating: Host }
    platform: { getDimensions(element: Host): Promise<Pick<Rect, 'width' | 'height'>> }
  }): MiddlewareResult | Promise<MiddlewareResult>
}

export let inner: (props: {
  listRef: RefObject<Array<Host | null>>
  index: number | null
  overflowRef: RefObject<SideObject | null>
  onFallbackChange?(fallback: boolean): void
  padding?: number
  minItemsVisible?: number
  referenceOverflowThreshold?: number
}) => Middleware

export let offset: (options?: OffsetOptions) => Middleware

export let shift: (options?: ShiftOptions) => Middleware

export let getOverflowAncestors: (element: Host) => SyntheticEvent['target'][]

export let useTypeahead: (
  context: Pick<FloatingInteractionContext, 'open' | 'dataRef'>,
  props: {
    listRef: RefObject<Array<string | null>>
    activeIndex: number | null
    selectedIndex?: number | null
    onMatch?(index: number): void
  }
) => InteractionProps

export function bindRuntimeOverlayPositioning(host: {
  useFloatingRaw: typeof useFloatingRaw
  FloatingOverrideContext: typeof FloatingOverrideContext
  safePolygon: typeof safePolygon
  useHover: typeof useHover
  useFocus: typeof useFocus
  inner: typeof inner
  offset: typeof offset
  shift: typeof shift
  getOverflowAncestors: typeof getOverflowAncestors
  useTypeahead: typeof useTypeahead
}) {
  ;({
    useFloatingRaw,
    FloatingOverrideContext,
    safePolygon,
    useHover,
    useFocus,
    inner,
    offset,
    shift,
    getOverflowAncestors,
    useTypeahead,
  } = host)
}
