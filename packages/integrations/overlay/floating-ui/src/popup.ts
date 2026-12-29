import {
  arrow,
  flip,
  hide as hideMiddleware,
  offset as offsetFn,
  shift,
  size as sizeMiddleware,
  type Alignment,
  type ArrowOptions,
  type Middleware,
  type MiddlewareState,
  type OffsetOptions,
  type SizeOptions,
} from './Floating'
import type { PositionOptions, Side } from '../../../../contracts/src/overlay/positioning'

const checkFloating =
  process.env.THESTRALUI_TARGET === 'native'
    ? {
        name: 'checkFloating',
        fn(data: MiddlewareState) {
          return {
            data: {
              hasFloating: !!data.rects.floating.width,
            },
          }
        },
      }
    : undefined

const transformOriginMiddleware = (arrowSize: number): Middleware => ({
  name: 'transformOrigin',
  options: arrowSize,
  fn({ placement, rects, middlewareData: { arrow } }) {
    const [side, align = 'center'] = placement.split('-') as [Side, Alignment?]
    const vertical = side === 'top' || side === 'bottom'
    const hidden = arrow?.centerOffset !== 0
    const size = hidden ? 0 : arrowSize
    const cross = hidden
      ? { start: '0%', center: '50%', end: '100%' }[align]
      : `${(arrow[vertical ? 'x' : 'y'] ?? 0) + size / 2}px`
    const edge =
      side === 'top' || side === 'left'
        ? rects.floating[vertical ? 'height' : 'width'] + size
        : -size
    const main = `${edge}px`
    return { data: vertical ? { x: cross, y: main } : { x: main, y: cross } }
  },
})

// Floating UI compares callbacks by source text. A new closure can have
// identical source but capture different geometry, so include its identity
// in the middleware dependencies when rebuilding a derived option.
function derivedDependencies(value: unknown) {
  return typeof value === 'function' ? [Symbol()] : undefined
}

// Published popups also accept legacy derivable options. Resolve those
// callbacks here with the complete middleware state supplied by Floating UI.
interface PopupOptions {
  isWeb: boolean
  offsetOptions: OffsetOptions
  allowFlip: boolean | Parameters<typeof flip>[0]
  stayInFrame: boolean | Parameters<typeof shift>[0]
  arrowEl: ArrowOptions['element'] | null
  arrowSize: NonNullable<PositionOptions['arrowSize']>
  resize?:
    | boolean
    | Omit<SizeOptions, 'apply'>
    | ((state: MiddlewareState) => Omit<SizeOptions, 'apply'>)
  applyResize: NonNullable<SizeOptions['apply']>
  applySize: NonNullable<SizeOptions['apply']>
}

export function popupMiddleware({
  isWeb,
  offsetOptions,
  allowFlip,
  stayInFrame,
  arrowEl,
  arrowSize,
  resize,
  applyResize,
  applySize,
}: PopupOptions): Middleware[] {
  return [
    // order matters: offset first, then flip, then shift, then arrow
    offsetFn(offsetOptions, derivedDependencies(offsetOptions)),
    allowFlip
      ? flip(
          typeof allowFlip === 'boolean' ? {} : allowFlip,
          derivedDependencies(allowFlip)
        )
      : null,
    // NOTE: shift's axis terminology is reversed vs flip/offset:
    // for top/bottom placements: mainAxis = horizontal, crossAxis = vertical
    // for left/right placements: mainAxis = vertical, crossAxis = horizontal
    // Even after flipping, neither side may fit a viewport-wide reference.
    stayInFrame
      ? shift(
          typeof stayInFrame === 'function'
            ? (state) => ({
                padding: 10,
                mainAxis: true,
                crossAxis: true,
                ...stayInFrame(state),
              })
            : {
                padding: 10,
                mainAxis: true,
                crossAxis: true,
                ...(typeof stayInFrame === 'object' ? stayInFrame : null),
              },
          derivedDependencies(stayInFrame)
        )
      : null,
    arrowEl ? arrow({ element: arrowEl }) : null,
    !isWeb && resize
      ? {
          name: 'viewportBounds',
          options: derivedDependencies(resize) ?? resize,
          async fn(state: MiddlewareState) {
            const { platform, elements } = state
            const rect = await platform.getClippingRect({
              element: elements.floating,
              boundary: 'clippingAncestors',
              rootBoundary: 'viewport',
              strategy: 'absolute',
            })
            const padding =
              typeof resize === 'function'
                ? resize(state).padding
                : typeof resize === 'object'
                  ? resize.padding
                  : undefined
            const amount = typeof padding === 'number' ? padding : 10
            return {
              data: {
                maxWidth: Math.max(0, rect.width - amount * 2),
                maxHeight: Math.max(0, rect.height - amount * 2),
              },
            }
          },
        }
      : null,
    checkFloating,
    process.env.THESTRALUI_TARGET !== 'native' && isWeb ? hideMiddleware() : null,
    process.env.THESTRALUI_TARGET !== 'native' && resize
      ? sizeMiddleware(
          typeof resize === 'function'
            ? (state) => ({
                padding:
                  typeof stayInFrame === 'object' ? (stayInFrame.padding ?? 10) : 10,
                ...resize(state),
                apply: applyResize,
              })
            : {
                padding:
                  typeof stayInFrame === 'object' ? (stayInFrame.padding ?? 10) : 10,
                ...(typeof resize === 'object' && resize),
                apply: applyResize,
              },
          derivedDependencies(resize)
        )
      : null,
    // Add size middleware for CSS custom properties (web only)
    process.env.THESTRALUI_TARGET !== 'native'
      ? sizeMiddleware({
          apply: applySize,
        })
      : null,
    // Transform origin middleware (web only)
    process.env.THESTRALUI_TARGET !== 'native'
      ? transformOriginMiddleware(arrowSize)
      : null,
  ].filter((item): item is Middleware => !!item)
}
