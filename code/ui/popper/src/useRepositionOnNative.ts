/**
 * Web gets this for free: floating-ui's autoupdate already watches resize and
 * scroll, so there is nothing to do here. The native sibling is the real one.
 */
export const useRepositionOnNative = (
  _update: () => void,
  _passThrough: boolean | undefined
) => {}

export {
  useFloating,
  arrow,
  flip,
  hide,
  offset,
  shift,
  size,
  type Alignment,
  type ArrowOptions,
  type Middleware,
  type MiddlewareState,
  type OffsetOptions,
  type SizeOptions,
  type UseFloatingOptions,
} from '@thestralui/floating'

export const getAnchorPressProps = (
  _props: unknown,
  _select: () => void
): object | undefined => undefined
