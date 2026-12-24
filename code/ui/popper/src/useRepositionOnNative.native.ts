import { useIsomorphicLayoutEffect } from '@thestralui/constants'
import { useConfiguration } from '@thestralui/core'
import {
  useFloating as useBaseFloating,
  type Middleware,
  type Rect,
  type UseFloatingProps,
} from '@thestralui/floating'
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
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      startTransition(() => {
        setKeyboardOpen(false)
      })
    })

    return () => {
      showSubscription.remove()
      hideSubscription.remove()
    }
  }, [])

  useIsomorphicLayoutEffect(() => {
    if (passThrough) return
    update()
  }, [passThrough, dimensions, keyboardOpen])
}

// Floating UI measures anchors in window coordinates. A native dialog
// reparents its portal host, so collision detection must use that body's
// bounds and the final position must be relative to its origin.
export function useFloating(props: UseFloatingProps) {
  const { nativeOverlayRoot } = useConfiguration()
  const middleware = React.useMemo(() => {
    if (!nativeOverlayRoot) return props.middleware
    const measure: Middleware = {
      name: 'overlayFrame',
      async fn({ middlewareData }) {
        const root = nativeOverlayRoot.current
        if (!root || middlewareData.overlayFrame) return {}
        const frame = await new Promise<Rect>((resolve) => {
          root.measureInWindow((x, y, width, height) => {
            // Match Floating UI's measureInWindow status-bar adjustment.
            const inset = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0
            resolve({ x, y: y + inset, width, height })
          })
        })
        return { data: frame }
      },
    }
    const local: Middleware = {
      name: 'overlayPosition',
      fn({ x, y, middlewareData }) {
        const frame = middlewareData.overlayFrame
        return frame ? { x: x - frame.x, y: y - frame.y } : {}
      },
    }
    const bounded = (props.middleware ?? [])
      .filter((item): item is Middleware => !!item)
      .map(
        ({ fn, ...item }): Middleware => ({
          ...item,
          fn(state) {
            const frame = state.middlewareData.overlayFrame
            return fn(
              frame
                ? {
                    ...state,
                    platform: { ...state.platform, getClippingRect: () => frame },
                  }
                : state
            )
          },
        })
      )
    return [measure, ...bounded, local]
  }, [props.middleware, nativeOverlayRoot])
  return useBaseFloating({ ...props, middleware })
}
