import type { RefObject } from 'react'
import type { Rect, Side } from '@thestralui/contracts/overlay/positioning'
import type {
  ArrowOptions,
  OffsetOptions,
  Middleware,
  SizeOptions,
  UseFloatingOptions,
  flip,
  shift,
} from './floating'

export let popupMiddleware: (options: {
  isWeb: boolean
  offsetOptions: OffsetOptions
  allowFlip: boolean | Parameters<typeof flip>[0]
  stayInFrame: boolean | Parameters<typeof shift>[0]
  arrowEl: ArrowOptions['element'] | null
  arrowSize: number
  resize?: boolean | Omit<SizeOptions, 'apply'>
  applyResize: NonNullable<SizeOptions['apply']>
  applySize: NonNullable<SizeOptions['apply']>
}) => Middleware[]

export let overlayMiddleware: <Root>(
  middleware: UseFloatingOptions['middleware'],
  nativeOverlayRoot: RefObject<Root | null> | undefined,
  opening: symbol,
  insets: Record<Side, number>,
  keyboardTop: () => number,
  measureOverlay: (root: Root) => Promise<Rect>,
  relativePosition: (
    element: unknown,
    x: number,
    y: number
  ) => Partial<Pick<Rect, 'x' | 'y'>> | Promise<Partial<Pick<Rect, 'x' | 'y'>>>,
  windowOffset: (element: object) => number
) => Middleware[]

export function bindBehaviorsPositioningMiddlewareCommon(host: {
  popupMiddleware: typeof popupMiddleware
}) {
  ;({ popupMiddleware } = host)
}

export function bindBehaviorsPositioningMiddlewareNative(host: {
  overlayMiddleware: typeof overlayMiddleware
}) {
  ;({ overlayMiddleware } = host)
}
