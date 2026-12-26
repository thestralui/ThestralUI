import { isWeb } from '@thestralui/constants'
import { useGet } from '@thestralui/core'
import { createRef, useCallback, useEffect, useMemo, type RefObject } from 'react'
import { useConstant } from '@thestralui/use-constant'
import { getGestureHandlerState } from './gestureState'
import { getSheetReleasePosition } from './keyboardAvoidance'
import type { ScrollBridge, SnapPointsMode } from './types'

// threshold in pixels for considering sheet "at top" position
// allows for small measurement variations
const AT_TOP_THRESHOLD = 5
const SCROLL_HANDOFF_THRESHOLD = 160

interface GesturePanConfig {
  positions: number[]
  frameSize: number
  setPosition: (pos: number) => void
  animateTo: (pos: number, animationOverride?: any) => void
  stopSpring: () => void
  scrollBridge: ScrollBridge
  setIsDragging: (val: boolean) => void
  getCurrentPosition: () => number
  resisted: (val: number, minY: number) => number
  disableDrag?: boolean
  isShowingInnerSheet?: boolean
  dismissOnSnapToBottom?: boolean
  snapPointsMode?: SnapPointsMode
  isKeyboardVisible?: boolean
  // set the animated position directly (for smooth dragging)
  setAnimatedPosition: (val: number) => void
  // ref to pause keyboard hide events during gesture (action-sheet pattern)
  pauseKeyboardHandler?: RefObject<boolean>
}

interface GesturePanResult {
  panGesture: any | null
  panGestureRef: RefObject<any>
  gestureHandlerEnabled: boolean
}

const initialGesture = {
  startY: 0,
  // accumulated position offset from all pan movements
  accumulatedOffset: 0,
  // track previous translation for direction detection (like actions-sheet)
  prevTranslationY: 0,
  // track if scroll was engaged (scrollY > 0) at some point
  scrollEngaged: false,
  // positions frozen at gesture start — keyboard may dismiss during drag (input blur),
  // causing positions to revert. Frozen positions ensure stable snap calculation.
  frozenPositions: [] as number[],
  frozenIsKeyboardVisible: false,
  startedBelowTop: false,
  upwardDragAfterTop: 0,
  scrollUnlockedAfterTop: false,
  keepScrollLockedAfterEnd: false,
}

/**
 * Hook that creates a Gesture.Pan() handler for use with react-native-gesture-handler.
 * This provides native-quality gesture coordination between Sheet and ScrollView.
 *
 * Uses state-based decision pattern (like gorhom/bottom-sheet and react-native-actions-sheet):
 * - Both pan and scroll gestures run simultaneously
 * - In onChange, we decide whether to process pan or let scroll handle it
 * - scrollBridge.setScrollEnabled toggles scroll on/off as needed
 *
 * Decision matrix:
 * 1. Sheet not fully open + swiping up -> pan handles (disable scroll)
 * 2. Sheet fully open + swiping up -> scroll handles (blockPan)
 * 3. Sheet not fully open + swiping down -> pan handles (unless scrolled)
 * 4. Sheet fully open + swiping down + scrollY=0 -> pan handles
 * 5. Sheet fully open + swiping down + scrollY>0 -> scroll handles (blockPan)
 *
 * Returns null for the gesture if RNGH is not available or drag is disabled.
 */
export function useGestureHandlerPan(config: GesturePanConfig): GesturePanResult {
  const {
    positions,
    frameSize,
    setPosition,
    animateTo,
    stopSpring,
    scrollBridge,
    setIsDragging,
    getCurrentPosition,
    resisted,
    disableDrag,
    isShowingInnerSheet,
    setAnimatedPosition,
    pauseKeyboardHandler,
  } = config

  const { enabled: gestureHandlerEnabled, Gesture } = getGestureHandlerState()
  const session = useConstant(createPanSession)
  const { cancelUnlock } = session
  const getReleaseConfig = useGet(config)

  useEffect(() => cancelUnlock, [cancelUnlock])

  const onEnd = useCallback(
    (closestPoint: number, keepScrollLocked: boolean) => {
      cancelUnlock()
      setIsDragging(false)
      session.releaseScroll(scrollBridge, keepScrollLocked)
      setPosition(closestPoint)
      animateTo(closestPoint)
    },
    [cancelUnlock, session, setIsDragging, scrollBridge, setPosition, animateTo]
  )

  const panGesture = useMemo(() => {
    // don't create gesture if disabled or RNGH not available
    if (
      !Gesture ||
      !gestureHandlerEnabled ||
      disableDrag ||
      isShowingInnerSheet ||
      !frameSize
    ) {
      return null
    }

    return createSheetPanGesture({
      Gesture,
      session,
      positions,
      frameSize,
      scrollBridge,
      pauseKeyboardHandler,
      getCurrentPosition,
      getReleaseConfig,
      resisted,
      stopSpring,
      cancelUnlock,
      onEnd,
      setIsDragging,
      setAnimatedPosition,
    })
  }, [
    session,
    Gesture,
    gestureHandlerEnabled,
    disableDrag,
    isShowingInnerSheet,
    frameSize,
    positions,
    scrollBridge,
    getCurrentPosition,
    getReleaseConfig,
    resisted,
    stopSpring,
    cancelUnlock,
    pauseKeyboardHandler,
    onEnd,
    setIsDragging,
    setAnimatedPosition,
  ])

  return {
    panGesture,
    panGestureRef: session.panGestureRef,
    gestureHandlerEnabled,
  }
}

// Gesture callbacks coordinate the mutable scroll bridge outside the render
// lifecycle. Keep the session when options change during an active drag.
function createPanSession() {
  let unlockTimer: ReturnType<typeof setTimeout> | undefined
  return {
    panGestureRef: createRef<any>(),
    state: { ...initialGesture },
    cancelUnlock() {
      clearTimeout(unlockTimer)
      unlockTimer = undefined
    },
    releaseScroll(bridge: ScrollBridge, keepLocked: boolean) {
      bridge.setParentDragging(false)
      bridge.lockScrollAtTop = false
      if (!keepLocked) {
        bridge.setScrollEnabled?.(true)
        return
      }
      bridge.setScrollEnabled?.(false, 0)
      unlockTimer = setTimeout(() => {
        unlockTimer = undefined
        bridge.setScrollEnabled?.(true)
      }, 160)
    },
  }
}

function createSheetPanGesture({
  Gesture,
  session,
  positions,
  frameSize,
  scrollBridge,
  pauseKeyboardHandler,
  getCurrentPosition,
  getReleaseConfig,
  resisted,
  stopSpring,
  cancelUnlock,
  onEnd,
  setIsDragging,
  setAnimatedPosition,
}: Pick<
  GesturePanConfig,
  | 'positions'
  | 'frameSize'
  | 'scrollBridge'
  | 'pauseKeyboardHandler'
  | 'getCurrentPosition'
  | 'resisted'
  | 'stopSpring'
  | 'setIsDragging'
  | 'setAnimatedPosition'
> & {
  Gesture: ReturnType<typeof getGestureHandlerState>['Gesture']
  session: ReturnType<typeof createPanSession>
  getReleaseConfig: () => GesturePanConfig
  cancelUnlock(): void
  onEnd(closestPoint: number, keepScrollLocked: boolean): void
}) {
  const minY = positions[0]
  const { panGestureRef, state: gs } = session

  // simultaneousHandlers pattern from react-native-actions-sheet
  // both gestures run simultaneously, we use blockPan to decide who handles
  const gesture = Gesture.Pan()
    .withRef(panGestureRef)
    // NO manualActivation - let both gestures run via simultaneousHandlers
    // activeOffsetY: activate pan when user moves 10px vertically (required on Android)
    .activeOffsetY([-10, 10])
    // failOffsetX: cancel pan if user moves 20px horizontally (horizontal scroll takes over)
    .failOffsetX([-20, 20])
    .shouldCancelWhenOutside(false)
    .onBegin(() => {
      // onBegin fires on ANY touch (including taps to focus inputs).
      // We do NOT set isDragging here — that would block keyboard animation.
      // Instead, isDragging is set in onStart (actual pan gesture recognized).
      Object.assign(gs, initialGesture)

      // lightweight: pause keyboard handler to suppress hide events during gesture.
      // This prevents keyboard flicker if input blurs before onStart.
      // If this is just a tap, onFinalize un-pauses without setting isDragging.
      if (pauseKeyboardHandler) {
        pauseKeyboardHandler.current = true
      }

      // check position at gesture begin - before direction is known
      const pos = getCurrentPosition()
      const atTop = pos <= minY + AT_TOP_THRESHOLD
      const currentScrollY = scrollBridge.y
      gs.startY = pos
      gs.scrollEngaged = currentScrollY > 0 // track if scroll is already engaged
      // freeze positions at gesture start so keyboard dismiss during drag
      // doesn't change snap targets mid-gesture
      gs.frozenPositions = [...positions]
      gs.frozenIsKeyboardVisible = getReleaseConfig().isKeyboardVisible === true
      gs.startedBelowTop = !atTop
      scrollBridge.lockScrollAtTop = false
      cancelUnlock()

      // if sheet not at top, DISABLE SCROLL immediately and lock to 0
      // this prevents scroll from firing before pan takes over
      if (!atTop) {
        scrollBridge.setScrollEnabled?.(false, 0)
      }
    })
    .onStart(() => {
      // onStart fires only when pan gesture is recognized (finger moved enough).
      // Safe to set isDragging here — this won't fire for taps to focus inputs.
      setIsDragging(true)

      scrollBridge.initialPosition = gs.startY
      stopSpring()
    })
    .onChange((event: { translationY: number; velocityY: number }) => {
      const { translationY } = event

      // determine direction by comparing translations (like react-native-actions-sheet)
      // this is more reliable than velocity which can be noisy during direction changes
      const isSwipingDown = gs.prevTranslationY < translationY
      const deltaY = translationY - gs.prevTranslationY
      gs.prevTranslationY = translationY

      const scrollY = scrollBridge.y
      // track if scroll has been engaged at some point (needed for handoff detection)
      if (scrollY > 0) {
        gs.scrollEngaged = true
      }

      // calculate current sheet position based on accumulated offset
      const currentPos = gs.startY + gs.accumulatedOffset
      const isCurrentlyAtTop = currentPos <= minY + AT_TOP_THRESHOLD
      const nodeIsScrolling = scrollY > 0

      // A downward drag scrolls until the content reaches its top. An upward
      // drag moves the sheet first, then hands off to scrollable content.
      const hasScrollableContent = scrollBridge.hasScrollableContent !== false
      let panHandles =
        !hasScrollableContent || (isSwipingDown ? !nodeIsScrolling : !isCurrentlyAtTop)
      if (
        hasScrollableContent &&
        !isSwipingDown &&
        isCurrentlyAtTop &&
        gs.startedBelowTop &&
        !gs.scrollUnlockedAfterTop
      ) {
        gs.upwardDragAfterTop += Math.max(0, -deltaY)
        gs.scrollUnlockedAfterTop = gs.upwardDragAfterTop >= SCROLL_HANDOFF_THRESHOLD
        panHandles = !gs.scrollUnlockedAfterTop
      }

      if (panHandles) {
        scrollBridge.lockScrollAtTop = gs.startedBelowTop && !gs.scrollUnlockedAfterTop
        // pan handles - disable scroll and move sheet
        // when swiping down at top after scroll was engaged: lock at current scroll position
        //   (handoff from scroll to pan — preserve scroll offset)
        // otherwise: always lock scroll to 0 (prevents scroll from firing during sheet drag)
        const lockTo =
          isCurrentlyAtTop && isSwipingDown && gs.scrollEngaged ? undefined : 0
        scrollBridge.setScrollEnabled?.(false, lockTo)

        // accumulate the delta for position calculation
        gs.accumulatedOffset += deltaY
        const newPosition = resisted(gs.startY + gs.accumulatedOffset, minY)

        // update position
        scrollBridge.paneY = newPosition
        setAnimatedPosition(newPosition)
        scrollBridge.setParentDragging(newPosition > minY)
      } else {
        scrollBridge.lockScrollAtTop = false
        // scroll handles - enable scroll so it can move freely
        scrollBridge.setScrollEnabled?.(true)
        scrollBridge.setParentDragging(false)
        // don't accumulate offset when scroll is handling
      }
    })
    .onEnd((event: { velocityY: number }) => {
      const { velocityY } = event
      const currentPos = gs.startY + gs.accumulatedOffset
      const keepScrollLockedAfterEnd = gs.startedBelowTop && !gs.scrollUnlockedAfterTop

      // clear scroll lock
      scrollBridge.lockScrollAtTop = false
      scrollBridge.scrollLockY = keepScrollLockedAfterEnd ? 0 : undefined
      gs.keepScrollLockedAfterEnd = keepScrollLockedAfterEnd

      // use frozen positions from gesture start — keyboard may have dismissed
      // during drag (input blur), reverting activePositions. Frozen positions
      // ensure the snap index reflects the user's intent at drag start.
      // The onEnd callback's animateTo uses latest activePositions for the
      // actual animation target, so the sheet ends up at the right place.
      const snapPositions = gs.frozenPositions.length > 0 ? gs.frozenPositions : positions
      const snapMinY = snapPositions[0]

      // if sheet is at top and scroll is engaged, just stay at top
      if (currentPos <= snapMinY + AT_TOP_THRESHOLD && scrollBridge.y > 0) {
        onEnd(0, keepScrollLockedAfterEnd)
        return
      }

      // snap calculation using frozen positions
      const velocity = velocityY / 1000
      const projectedEnd = currentPos + frameSize * velocity * 0.2

      const releaseConfig = getReleaseConfig()
      const closestPoint = getSheetReleasePosition({
        positions: snapPositions,
        projectedEnd,
        currentPosition: currentPos,
        frameSize,
        dismissOnSnapToBottom: releaseConfig.dismissOnSnapToBottom === true,
        snapPointsMode: releaseConfig.snapPointsMode ?? 'percent',
        isKeyboardVisible: gs.frozenIsKeyboardVisible,
        isWeb,
      })

      onEnd(closestPoint, keepScrollLockedAfterEnd)
    })
    .onFinalize(() => {
      // clear scroll lock on finalize too (safety)
      scrollBridge.lockScrollAtTop = false
      scrollBridge.scrollLockY = gs.keepScrollLockedAfterEnd ? 0 : undefined
      // A tap can dismiss the keyboard before the pan fails. Flush that
      // pending hide just as we do when an active drag ends.
      setIsDragging(false)
    })
    .runOnJS(true)
  return gesture
}
