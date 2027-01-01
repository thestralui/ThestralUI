import type { Middleware, UseFloatingOptions } from './Floating'
import type { Rect, Side } from '@thestralui/contracts/overlay/positioning'

// The root may have changed since render if the portal moved. Read the ref
// when Floating UI measures, and keep all coordinates in the same window.
export function overlayMiddleware<Root>(
  middleware: UseFloatingOptions['middleware'],
  nativeOverlayRoot: { current?: Root | null } | null | undefined,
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
): Middleware[] {
  const measurement: Middleware = {
    name: 'measurement',
    options: opening,
    fn({ elements }) {
      return {
        data: { opening, reference: elements.reference, floating: elements.floating },
      }
    },
  }
  const measure: Middleware = {
    name: 'overlayFrame',
    async fn({ middlewareData, elements, rects }) {
      const root = nativeOverlayRoot?.current
      if (!root) {
        // Floating UI adds the status bar to measured Android anchors. In
        // an edge-to-edge window Fabric already includes it. Correct the
        // reference once, even if an arrow or flip restarts positioning.
        if (
          !('measure' in elements.reference) ||
          middlewareData.overlayFrame?.reference === rects.reference
        )
          return {}
        const offset = windowOffset(elements.floating)
        if (!offset) return {}
        const reference = { ...rects.reference, y: rects.reference.y - offset }
        return { data: { reference }, reset: { rects: { ...rects, reference } } }
      }
      if (middlewareData.overlayFrame?.rect) return {}
      const frame = await measureOverlay(root)
      return { data: { rect: frame } }
    },
  }
  const local: Middleware = {
    name: 'overlayPosition',
    async fn({ x, y, middlewareData, elements }) {
      const frame = middlewareData.overlayFrame?.rect
      // The dialog bounds every panel. Only a portal draws directly in
      // the dialog body. Inline panels use their own parent's origin.
      const position = await relativePosition(elements.floating, x, y)
      if (frame && position.x == null && position.y == null)
        return { x: x - frame.x, y: y - frame.y }
      return position
    },
  }
  const bounded = (middleware ?? [])
    .filter((item): item is Middleware => !!item)
    .map(
      ({ fn, ...item }): Middleware => ({
        ...item,
        fn(state) {
          const frame = state.middlewareData.overlayFrame?.rect
          return fn({
            ...state,
            platform: {
              ...state.platform,
              async getClippingRect(args) {
                const top = keyboardTop()
                if (frame)
                  return {
                    ...frame,
                    height: Math.max(0, Math.min(frame.height, top - frame.y)),
                  }
                const window = await state.platform.getClippingRect(args)
                return {
                  x: window.x + insets.left,
                  y: window.y + insets.top,
                  width: Math.max(0, window.width - insets.left - insets.right),
                  height: Math.max(
                    0,
                    Math.min(window.height - insets.bottom, top - window.y) - insets.top
                  ),
                }
              },
            },
          })
        },
      })
    )
  return [{ ...measure, options: insets }, ...bounded, local, measurement]
}
