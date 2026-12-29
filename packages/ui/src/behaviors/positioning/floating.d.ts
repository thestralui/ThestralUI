import type { AriaAttributes, ComponentRef, RefObject, SyntheticEvent } from 'react'
import type {
  FlipOptions,
  OverflowOptions,
  Positioning,
  Rect,
} from '../../../../contracts/src/overlay/positioning'
import type { ThestralUIElement } from '../../styling/types/types'
import type { ViewProps } from '../../styling/types/native-view'
import type {
  Middleware,
  PopupTriggerMap,
  ReferenceType,
  UseFloatingOptions,
} from '../../runtime/overlay/positioning'

export { FloatingOverrideContext, offset, shift } from '../../runtime/overlay/positioning'
export type { OffsetOptions } from '../../../../contracts/src/overlay/positioning'
export type { Middleware, PopupTriggerMap, ReferenceType, UseFloatingOptions }

type Panel = ComponentRef<'span'>
type Anchor = NonNullable<ReturnType<Panel['querySelector']>>
export type Coords = Pick<Rect, 'x' | 'y'>
export type Alignment = 'start' | 'end'
export type MiddlewareState = Parameters<Middleware['fn']>[0]
export type ArrowOptions = { element: Panel | null }
export type SizeOptions = OverflowOptions & {
  apply?(
    state: MiddlewareState & {
      availableHeight: number
      availableWidth: number
    }
  ): void
}
export function arrow(options: ArrowOptions): Middleware
export function hide(options?: OverflowOptions): Middleware
export function size(options?: SizeOptions): Middleware
export function flip(options?: FlipOptions): Middleware
export function getOverflowAncestors(element: Anchor): SyntheticEvent['target'][]
export const platform: { isRTL?(host: Anchor): boolean }
export type UseFloatingProps = UseFloatingOptions & {
  sameScrollView?: boolean
  platform?: typeof platform
}

type Position = ReturnType<Positioning<ThestralUIElement>['useFloating']>
type AnchorProps = Pick<
  ViewProps,
  'onFocus' | 'onBlur' | 'onPointerEnter' | 'onMouseEnter' | 'onMouseLeave'
>
export type UseFloatingReturn = Omit<Position, 'refs'> & {
  refs: {
    setReference(host: ThestralUIElement | ReferenceType | null): void
    setFloating(host: ThestralUIElement | null): void
    reference: RefObject<ThestralUIElement | ReferenceType | null>
    floating: RefObject<ThestralUIElement | null>
  }
  elements: {
    reference: ThestralUIElement | ReferenceType | null
    floating: ThestralUIElement | null
  }
  middlewareData: {
    arrow?: Partial<Coords> & { centerOffset: number }
    // The native checkFloating middleware publishes a boolean for each measured frame.
    checkFloating: { hasFloating: boolean }
    transformOrigin?: { x: string; y: string }
    hide?: { referenceHidden?: boolean }
    viewportBounds?: { maxWidth?: number; maxHeight?: number }
    measurement?: { opening: symbol; reference: unknown; floating: unknown }
  }
  getReferenceProps?(props: { ref: unknown }): AnchorProps | undefined
  getFloatingProps?(props: { ref: unknown }): Pick<
    ViewProps,
    'role' | 'aria-label' | 'aria-labelledby' | 'aria-modal'
  > &
    Pick<AriaAttributes, 'aria-describedby'> & {
      style?: object
    }
  triggerElements?: PopupTriggerMap
  onHoverReference?(event: unknown): void
  onLeaveReference?(): void
}

export function useFloating(props: UseFloatingProps): UseFloatingReturn
