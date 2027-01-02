import { ThestralUIProvider as renderer } from '../../runtime/ports/component-host'
import { useIsomorphicLayoutEffect } from '../../runtime/environment'
import { useConfiguration } from '../../styling/ComponentContext'
import { type ViewProps } from '../../styling/types/native-view'
import {
  useFloating as useBaseFloating,
  arrow,
  flip,
  hide,
  offset,
  shift,
  size,
  type UseFloatingProps,
  type UseFloatingReturn,
} from './floating'
import { getSafeArea } from '../../styling/ports/native-controls'
import { startTransition } from '../../runtime/start-transition'
import * as React from 'react'
import * as Native from '../../styling/ports/native-host'
import { createAnchorObserver } from '../../runtime/overlay/popup-anchor'
import { NativePortalFrame } from '../layering/portal/portalRoot'
import { panelFrames } from './usePosition'
import { overlayMiddleware } from './middleware'

export { arrow, flip, hide, offset, shift, size }

let observer: ReturnType<typeof createAnchorObserver> | undefined
function anchorObserver() {
  return (observer ??= createAnchorObserver(
    Native,
    (run) => renderer.requestFrame(run),
    (frame) => renderer.cancelFrame(frame)
  ))
}

/**
 * Native has no autoupdate, so the floating position is recomputed by hand
 * whenever the two things that invalidate it change: the window (orientation,
 * scale) and the soft keyboard.
 */
export const useRepositionOnNative = (
  update: () => void,
  passThrough: boolean | undefined
) => {
  const dimensions = Native.useWindowDimensions()

  const [keyboardOpen, setKeyboardOpen] = React.useState(false)
  React.useEffect(() => {
    return anchorObserver().watchKeyboard(update, (open) => {
      startTransition(() => setKeyboardOpen(open))
    })
  }, [update])

  useIsomorphicLayoutEffect(() => {
    if (passThrough) return
    update()
  }, [passThrough, dimensions, keyboardOpen, update])
}

// Floating UI measures anchors in window coordinates. A native dialog
// reparents its portal host, so collision detection must use that body's
// bounds and the final position must be relative to its origin.
export function useFloating(props: UseFloatingProps): UseFloatingReturn {
  const { keyboardTop, measureOverlay, relativePosition, observeAnchor } =
    anchorObserver()
  const frame = React.useContext(NativePortalFrame)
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
    function crossesPortal(element: object) {
      const destination = panelFrames.get(element)
      return destination && destination !== frame
    }
    return overlayMiddleware(
      props.middleware,
      nativeOverlayRoot,
      opening,
      insets,
      keyboardTop,
      measureOverlay,
      (element, x, y) => {
        // An inline panel shares the Popper's frame. Crossing a portal
        // already puts the panel in window coordinates.
        return crossesPortal(element as object) ? {} : relativePosition(element, x, y)
      },
      (element) =>
        Native.Platform.OS === 'android' &&
        crossesPortal(element) &&
        Native.DeviceInfo.getConstants().isEdgeToEdge
          ? (Native.StatusBar.currentHeight ?? 0)
          : 0
    )
  }, [
    props.middleware,
    nativeOverlayRoot,
    opening,
    insets,
    keyboardTop,
    measureOverlay,
    relativePosition,
    frame,
  ])
  const result = useBaseFloating({ ...props, middleware })
  const { update } = result
  const reference = result.elements.reference
  React.useEffect(() => {
    if (props.open) return observeAnchor(reference, update)
  }, [props.open, reference, update, observeAnchor])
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
