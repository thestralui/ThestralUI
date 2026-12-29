import type { RefObject } from 'react'
import type { Rect, Side } from '../../../../contracts/src/overlay/positioning'
import type {
  ArrowOptions,
  OffsetOptions,
  Middleware,
  SizeOptions,
  UseFloatingOptions,
  flip,
  shift,
} from './floating'

export function popupMiddleware(options: {
  isWeb: boolean
  offsetOptions: OffsetOptions
  allowFlip: boolean | Parameters<typeof flip>[0]
  stayInFrame: boolean | Parameters<typeof shift>[0]
  arrowEl: ArrowOptions['element'] | null
  arrowSize: number
  resize?: boolean | Omit<SizeOptions, 'apply'>
  applyResize: NonNullable<SizeOptions['apply']>
  applySize: NonNullable<SizeOptions['apply']>
}): Middleware[]

export function overlayMiddleware<Root>(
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
  ) => Partial<Pick<Rect, 'x' | 'y'>> | Promise<Partial<Pick<Rect, 'x' | 'y'>>>
): Middleware[]
