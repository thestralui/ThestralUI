/**
 * Hook for cross-animation-driver toast drag animations.
 *
 * Animation strategy (all cross-driver):
 * - AnimatePresence => enter/exit styles
 * - transition prop => non-interactive styles (stacking, scale, opacity)
 * - useAnimatedNumber/Style => interactive styles (drag gestures only)
 *
 * This hook handles ONLY the drag gesture animations.
 * Uses the same pattern as Sheet for universal animation support.
 *
 * On web, pointer moves write directly to the drag wrapper to avoid a render on
 * every event. Native uses the public animated-number hooks and driver view.
 */

import { moveToast, animateSpring } from '../../../runtime/ports/toast-drag'
import { isWeb } from '../../../runtime/environment'
import {
  useAnimatedNumber,
  useAnimatedNumbersStyle,
  useAnimationDriver,
} from '../../../styling/motion/useAnimationDriver'
import { useEvent } from '../../../runtime/event'
import { View as ThestralUIView } from '../../../styling/types/native-view'
import * as React from 'react'

export interface UseToastAnimationsOptions {
  /**
   * Called when exit animation completes
   */
  onExitComplete?: () => void
  /**
   * When true, animations complete instantly (accessibility)
   */
  reducedMotion?: boolean
}

export interface ToastAnimationValues {
  /** set drag offset directly (no animation, for gesture moves) */
  setDragOffset: (x: number, y: number) => void
  /** spring back to origin after cancelled drag */
  springBack: (onComplete?: () => void) => void
  /** animate out in a direction after successful swipe, with optional velocity for smooth continuation */
  animateOut: (
    direction: 'left' | 'right' | 'up' | 'down',
    velocity?: number,
    onComplete?: () => void
  ) => void
  /** stop any running animations */
  stop: () => void
  /** the animated style to spread on the AnimatedView (for motion/reanimated drivers) */
  animatedStyle: any
  /** the animated view component from the driver, whose props are driver-specific */
  AnimatedView: React.ComponentType<any>
  /** ref to attach to the drag wrapper element (for CSS driver direct DOM updates) */
  dragRef: React.RefObject<HTMLDivElement | null>
}

const SPRING_CONFIG = {
  type: 'spring' as const,
  damping: 30,
  stiffness: 400,
  mass: 0.5,
}

const EXIT_DISTANCE = 200

function useNativeDragValues() {
  const translateX = useAnimatedNumber(0)
  const translateY = useAnimatedNumber(0)
  const animatedStyle = useAnimatedNumbersStyle(
    [translateX, translateY],
    (x: number, y: number) => {
      'worklet'
      return { transform: [{ translateX: x }, { translateY: y }] }
    }
  )
  return { translateX, translateY, animatedStyle }
}

const useDragValues = isWeb
  ? () => ({ translateX: undefined, translateY: undefined, animatedStyle: undefined })
  : useNativeDragValues

export function useToastAnimations(
  options: UseToastAnimationsOptions = {}
): ToastAnimationValues {
  const { onExitComplete, reducedMotion } = options

  const animationDriver = useAnimationDriver()
  const AnimatedView = (animationDriver.View ??
    ThestralUIView) as React.ComponentType<any>

  // ref for direct DOM manipulation during web pointer moves
  const dragRef = React.useRef<HTMLDivElement>(null)
  const cancelAnimationRef = React.useRef<(() => void) | null>(null)
  const currentOffsetRef = React.useRef({ x: 0, y: 0 })

  // on web, use direct DOM for drag to avoid a render for every pointer event
  // on native, use the animation driver's AnimatedView + animatedStyle
  const useDirectDom = isWeb

  // Web moves the DOM wrapper directly. Only the native renderer needs
  // animated-number hooks, which the basic CSS driver does not provide.
  const { translateX, translateY, animatedStyle } = useDragValues()

  // set drag offset directly (no animation) - used during gesture
  const setDragOffset = useEvent((x: number, y: number) => {
    // cancel any running animation (e.g., spring back from previous gesture)
    cancelAnimationRef.current?.()
    cancelAnimationRef.current = null

    currentOffsetRef.current = { x, y }

    if (useDirectDom && dragRef.current) {
      moveToast(dragRef.current, x, y, true)
    } else {
      // use animation driver for motion/reanimated
      translateX?.setValue(x, { type: 'direct' })
      translateY?.setValue(y, { type: 'direct' })
    }
  })

  // spring back to origin after cancelled drag
  const springBack = useEvent((onComplete?: () => void) => {
    // cancel any running animation
    cancelAnimationRef.current?.()

    if (reducedMotion) {
      // instant for reduced motion
      if (useDirectDom && dragRef.current) {
        moveToast(dragRef.current, 0, 0)
      } else {
        translateX?.setValue(0, { type: 'direct' })
        translateY?.setValue(0, { type: 'direct' })
      }
      currentOffsetRef.current = { x: 0, y: 0 }
      onComplete?.()
      return
    }

    if (useDirectDom && dragRef.current) {
      // use JS spring animation for CSS driver
      const { x, y } = currentOffsetRef.current
      cancelAnimationRef.current = animateSpring(
        dragRef.current,
        x,
        y,
        0,
        0,
        SPRING_CONFIG,
        () => {
          currentOffsetRef.current = { x: 0, y: 0 }
          onComplete?.()
        }
      )
    } else {
      // use animation driver for motion/reanimated
      translateX?.setValue(0, SPRING_CONFIG)
      translateY?.setValue(0, SPRING_CONFIG, onComplete)
    }
  })

  // animate out in a direction after successful swipe
  // velocity is in px/ms from gesture, used for smooth momentum continuation
  const animateOut = useEvent(
    (
      direction: 'left' | 'right' | 'up' | 'down',
      velocity?: number,
      onComplete?: () => void
    ) => {
      // cancel any running animation
      cancelAnimationRef.current?.()

      const { x: curX, y: curY } = currentOffsetRef.current

      // ensure exit target is always further than current drag position
      // (user may have dragged past EXIT_DISTANCE already)
      let exitX =
        direction === 'left' ? -EXIT_DISTANCE : direction === 'right' ? EXIT_DISTANCE : 0
      let exitY =
        direction === 'up' ? -EXIT_DISTANCE : direction === 'down' ? EXIT_DISTANCE : 0

      if (direction === 'left' && curX < exitX) exitX = curX - 50
      else if (direction === 'right' && curX > exitX) exitX = curX + 50
      if (direction === 'up' && curY < exitY) exitY = curY - 50
      else if (direction === 'down' && curY > exitY) exitY = curY + 50

      if (reducedMotion) {
        // instant for reduced motion
        if (useDirectDom && dragRef.current) {
          moveToast(dragRef.current, exitX, exitY)
        } else {
          translateX?.setValue(exitX, { type: 'direct' })
          translateY?.setValue(exitY, { type: 'direct' })
        }
        onComplete?.()
        onExitComplete?.()
        return
      }

      // convert velocity from px/ms to px/frame (assuming 60fps = 16.67ms/frame)
      // multiply by ~500 to get a reasonable initial velocity for the spring
      const velocityScale = (velocity ?? 0) * 500
      const initialVelocityX =
        direction === 'left' ? -velocityScale : direction === 'right' ? velocityScale : 0
      const initialVelocityY =
        direction === 'up' ? -velocityScale : direction === 'down' ? velocityScale : 0

      // exit animation config - tuned for smooth momentum continuation
      const exitConfig = {
        damping: 25,
        stiffness: 350,
        mass: 0.4,
        initialVelocityX,
        initialVelocityY,
        fadeOut: true,
      }

      if (useDirectDom && dragRef.current) {
        // use JS spring animation for CSS driver
        const { x, y } = currentOffsetRef.current
        cancelAnimationRef.current = animateSpring(
          dragRef.current,
          x,
          y,
          exitX,
          exitY,
          exitConfig,
          () => {
            onComplete?.()
            onExitComplete?.()
          }
        )
      } else {
        // animation driver path (reanimated/RN)
        const springConfig = {
          type: 'spring' as const,
          damping: 25,
          stiffness: 350,
          mass: 0.4,
        }
        translateX?.setValue(exitX, springConfig)
        translateY?.setValue(exitY, springConfig, () => {
          onComplete?.()
          onExitComplete?.()
        })
      }
    }
  )

  const stop = useEvent(() => {
    cancelAnimationRef.current?.()
    translateX?.stop()
    translateY?.stop()
  })

  // cleanup on unmount
  React.useEffect(() => {
    return () => {
      cancelAnimationRef.current?.()
    }
  }, [])

  return {
    setDragOffset,
    springBack,
    animateOut,
    stop,
    animatedStyle,
    AnimatedView,
    dragRef,
  }
}
