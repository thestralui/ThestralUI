export type {
  AlignedPlacement,
  Alignment,
  ArrowOptions,
  AutoPlacementOptions,
  AutoUpdateOptions,
  Axis,
  Boundary,
  ClientRectObject,
  ComputePositionConfig,
  ComputePositionReturn,
  Coords,
  DetectOverflowOptions,
  Dimensions,
  ElementContext,
  ElementRects,
  Elements,
  FlipOptions,
  FloatingElement,
  HideOptions,
  InlineOptions,
  Length,
  Middleware,
  MiddlewareData,
  MiddlewareReturn,
  MiddlewareState,
  NodeScroll,
  OffsetOptions,
  Padding,
  Placement,
  Platform,
  Rect,
  ReferenceElement,
  ReferenceType,
  RootBoundary,
  ShiftOptions,
  Side,
  SideObject,
  SizeOptions,
  Strategy,
  UseFloatingData,
  UseFloatingOptions,
  VirtualElement,
} from '@thestralui/floating-ui/Floating'

export {
  arrow,
  autoPlacement,
  autoUpdate,
  detectOverflow,
  flip,
  getOverflowAncestors,
  hide,
  inline,
  limitShift,
  offset,
  platform,
  shift,
  size,
} from '@thestralui/floating-ui/Floating'

export {
  useFloating,
  FloatingOverrideContext,
  type UseFloatingReturn,
  type UseFloatingProps,
  type UseFloatingFn,
  type UseFloatingOverrideFn,
} from './useFloating'

// raw useFloating without FloatingOverrideContext — use when building
// override context factories to avoid infinite recursion
export { useFloating as useFloatingRaw } from '@thestralui/floating-ui/Floating'

// event emitter for hook coordination
export { createFloatingEvents } from '@thestralui/ui/runtime/overlay/createFloatingEvents'

// multi-trigger coordination
export { PopupTriggerMap } from '@thestralui/ui/runtime/overlay/PopupTriggerMap'

// interaction hooks
export { useInteractions } from '@thestralui/ui/runtime/overlay/useInteractions'
export { useHover } from './interactions/useHover'
export { safePolygon } from './interactions/safePolygon'
export { useFocus } from './interactions/useFocus'
export { useRole } from '@thestralui/ui/runtime/overlay/useRole'
export { useClick } from './interactions/useClick'
export { useListNavigation } from './interactions/useListNavigation'
export { useTypeahead } from './interactions/useTypeahead'
export { useInnerOffset } from './interactions/useInnerOffset'
export {
  FloatingDelayGroup,
  useDelayGroup,
  useDelayGroupContext,
} from '@thestralui/ui/runtime/overlay/useDelayGroup'

// middleware
export { inner } from './middleware/inner'

// types
export type {
  ElementProps,
  FloatingEvents,
  FloatingInteractionContext,
  OpenChangeReason,
  UseHoverProps,
  HandleCloseFn,
  SafePolygonOptions,
  UseFocusProps,
  UseRoleProps,
  UseClickProps,
  UseListNavigationProps,
  UseTypeaheadProps,
  UseInnerOffsetProps,
  Delay,
} from './interactions/types'
