import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import { useConfiguration, type ViewProps } from '@thestralui/core'
import {
  useFloating as useBaseFloating,
  type Middleware,
  type Rect,
  type UseFloatingProps,
  type UseFloatingReturn,
} from '@thestralui/floating'
import { getSafeArea } from '@thestralui/native'
import { startTransition } from '@thestralui/start-transition'
import * as React from 'react'
import { Keyboard, Platform, StatusBar, useWindowDimensions } from 'react-native'

/**
 * Native has no autoupdate, so the floating position is recomputed by hand
 * whenever the two things that invalidate it change: the window (orientation,
 * scale) and the soft keyboard.
 */
export const useRepositionOnNative = (
  update: () => void,
  passThrough: boolean | undefined
) => {
  const dimensions = useWindowDimensions()

  const [keyboardOpen, setKeyboardOpen] = React.useState(false)
  React.useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', () => {
      startTransition(() => {
        setKeyboardOpen(true)
      })
    })
    const frameSubscription = Keyboard.addListener('keyboardDidChangeFrame', update)
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      startTransition(() => {
        setKeyboardOpen(false)
      })
    })

    return () => {
      showSubscription.remove()
      hideSubscription.remove()
      frameSubscription.remove()
    }
  }, [update])

  useIsomorphicLayoutEffect(() => {
    if (passThrough) return
    update()
  }, [passThrough, dimensions, keyboardOpen, update])
}

// Read the current host at measurement time, including after portal reparenting.
function getOverlayRoot(root: ReturnType<typeof useConfiguration>['nativeOverlayRoot']) {
  return root?.current
}

// Floating UI measures anchors in window coordinates. A native dialog
// reparents its portal host, so collision detection must use that body's
// bounds and the final position must be relative to its origin.
export function useFloating(props: UseFloatingProps): UseFloatingReturn {
  const { nativeOverlayRoot } = useConfiguration()
  const safe = getSafeArea()
  const insets = React.useSyncExternalStore(
    safe.subscribe,
    safe.getInsets,
    safe.getInsets
  )
  // Native Floating UI retains its last coordinates while a new asynchronous
  // measurement is pending. Mark each result with its opening and actual nodes.
  const opening = React.useMemo(
    () => Symbol(props.open ? 'open' : 'closed'),
    [props.open]
  )
  const middleware = React.useMemo(() => {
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
      async fn({ middlewareData }) {
        const root = getOverlayRoot(nativeOverlayRoot)
        // Floating UI creates an empty data object even when there is no
        // overlay. Only a measured rect changes the window coordinate space.
        if (!root || middlewareData.overlayFrame?.rect) return {}
        const frame = await new Promise<Rect>((resolve) => {
          root.measureInWindow((x, y, width, height) => {
            // Match Floating UI's measureInWindow status-bar adjustment.
            const inset = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0
            resolve({ x, y: y + inset, width, height })
          })
        })
        return { data: { rect: frame } }
      },
    }
    const local: Middleware = {
      name: 'overlayPosition',
      async fn({ x, y, middlewareData, elements }) {
        const frame = middlewareData.overlayFrame?.rect
        if (frame) return { x: x - frame.x, y: y - frame.y }
        // Fabric exposes parentElement for inline (non-portaled) content.
        // Do not mix viewport-relative coordinates with the parent's origin.
        const parent = (
          elements.floating as unknown as {
            parentElement?: {
              measureInWindow?: (read: (x: number, y: number) => void) => void
            }
          }
        ).parentElement
        if (!parent?.measureInWindow) return {}
        return new Promise<{ x: number; y: number }>((resolve) => {
          parent.measureInWindow!((left, top) => {
            const status = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0
            resolve({ x: x - left, y: y - top - status })
          })
        })
      },
    }
    const bounded = (props.middleware ?? [])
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
                  const top = Keyboard.metrics?.()?.screenY ?? Infinity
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
  }, [props.middleware, nativeOverlayRoot, opening, insets])
  const result = useBaseFloating({ ...props, middleware })
  const { update } = result
  const reference = result.elements.reference
  React.useEffect(() => {
    if (!props.open || !reference || !('measureInWindow' in reference)) return
    const anchor = reference as unknown as {
      measureInWindow: (
        read: (x: number, y: number, width: number, height: number) => void
      ) => void
    }
    let frame = 0,
      disposed = false
    let last: string | undefined
    // Native scroll events belong to the ancestor, which can be a list
    // outside our tree. Observe the live anchor only while a panel is open.
    function sample() {
      if (disposed) return
      anchor.measureInWindow((x, y, width, height) => {
        if (disposed) return
        const position = [x, y, width, height].join(',')
        if (last !== undefined && last !== position) update()
        last = position
        frame = requestAnimationFrame(sample)
      })
    }
    frame = requestAnimationFrame(sample)
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
    }
  }, [props.open, reference, update])
  const measurement = result.middlewareData.measurement
  const isPositioned =
    measurement?.opening === opening &&
    measurement.reference === result.elements.reference &&
    measurement.floating === result.elements.floating
  // An older, slower measurement can resolve after the new result.
  useIsomorphicLayoutEffect(() => {
    if (props.open && measurement && !isPositioned) update()
  }, [props.open, measurement, isPositioned, update])
  return { ...result, isPositioned }
}

export function getAnchorPressProps(props: ViewProps, select: () => void): ViewProps {
  return {
    onPressIn(event) {
      select()
      props.onPressIn?.(event)
    },
    onPress(event) {
      select()
      props.onPress?.(event)
    },
  }
}
