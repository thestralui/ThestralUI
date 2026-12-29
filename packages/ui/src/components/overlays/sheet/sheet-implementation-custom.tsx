import {
  nextDismissalOrder,
  ownsDismissal,
  registerDismissal,
} from '../../../runtime/overlay/dismissal'
import { useAdaptedOverlay } from './use-adapted-overlay'
import {
  getNativeCapabilities,
  guardDrawnControl,
} from '../../../runtime/ports/control-mode'
import {
  ProvideAdaptContext,
  useAdaptContext,
} from '../../../behaviors/layering/adapt/Adapt'
import { AnimatePresence } from '../../../behaviors/presence/AnimatePresence'
// leaf subpath: the grammar itself belongs to the drivers, not to every sheet
import { getTransitionResolver } from '../../../runtime/transitionResolver'
import { useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { FocusScope } from '../../../behaviors/focus/scope/FocusScope.native'
import { useComposedRefs } from '../../../runtime/refs'
import { createChangeEventDetails } from '../../../styling/eventDetails'
import { LayoutMeasurementController } from '../../../runtime/hook-ports'
import { View as ThestralUIView } from '../../../styling/types/native-view'
import {
  useAnimationDriver,
  useAnimatedNumber,
  useAnimatedNumberStyle,
} from '../../../styling/motion/useAnimationDriver'
import { useReducedMotion } from '../../../styling/motion/useReducedMotion'
import { useDidFinishSSR } from '../../../runtime/hydration'
import { useEvent } from '../../../runtime/event'
import { useThemeName } from '../../../styling/theme/useThemeName'
import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { formatDiagnostic } from '../../../runtime/formatDiagnostic'
import { needsPortalRepropagation } from '../../../behaviors/layering/portal/constants'
import { Portal } from '../../../behaviors/layering/Portal'
import React, { useState } from 'react'
import type { PanResponderConfig } from '../../../styling/ports/pan'
import type {
  GestureResponderEvent,
  LayoutChangeEvent,
  PanResponderGestureState,
  ViewInstance as View,
} from '../../../styling/types/native'
import { ParentSheetContext, SheetInsideSheetContext } from './sheet.contexts'
import { SHEET_OVERLAY_MARKER } from './sheet.constants'
import { getGestureHandlerState } from './gesture-state'
import { SheetDragSurface } from './sheet-drag-surface'
import { getStableViewportHeight } from './stable-viewport-height'
import { SheetPanGestureRefContext, useWebSheetPan } from './gesture-sheet-context'
import { resisted } from './sheet.helpers'
import {
  getKeyboardAdjustedSheetY,
  getKeyboardOccludedHeight,
  getSheetReleasePosition,
} from './sheet.model'
import {
  getWebKeyboardResizeHeight,
  getMaxViewportHeight,
  getVisibleViewportHeight,
  trackSheetViewport,
  suspendSheetSelection,
  sheetEscapeTarget,
  sheetContains,
  MIN_KEYBOARD_HEIGHT,
} from '../../../styling/ports/sheet-viewport'
import {
  SheetAnimatedPositionContext,
  SheetOverlayLayerContext,
  SheetProvider,
} from './sheet-context'
import type {
  SheetProps,
  SheetTransitionCause,
  SheetTransitionEvent,
  SnapPointsMode,
} from './sheet.types'
import { useGestureHandlerPan } from './use-gesture-handler-pan'
import { useKeyboardControllerSheet } from './use-keyboard-controller-sheet'
import { SafeAreaInsetsContext, useSafeAreaInsets } from './use-safe-area-insets'
import { useSheetListboxTarget } from './use-sheet-listbox-target'
import { useSheetOpenState } from './use-sheet-open-state'
import { useSheetProviderProps } from './use-sheet-provider-props'

const isWeb = process.env.THESTRALUI_TARGET !== 'native'
const useSheetInsets = isWeb ? () => null : useSafeAreaInsets
const usePortalAdapt = isWeb ? () => undefined : useAdaptContext

// On native, keyboard occlusion padding grows a fit sheet, which then needs
// more padding. Pin it to the pre-keyboard frame to break that feedback loop.
// The web viewport already does this without an extra effect.
const usePreKeyboardFrame = isWeb ? () => null : useNativePreKeyboardFrame
function useNativePreKeyboardFrame(
  enabled: boolean,
  open: boolean,
  visible: boolean,
  size: number
) {
  const frame = React.useRef(0)
  React.useEffect(() => {
    if (enabled && open && !visible && size > 0) frame.current = size
  }, [enabled, open, visible, size])
  return frame
}

// FocusScope handles entry and exit on the web.
const useSheetFocus = isWeb ? () => {} : useNativeSheetFocus
function useNativeSheetFocus(
  open: boolean,
  adapted: ReturnType<typeof useAdaptedOverlay>
) {
  const focusOwner = useEvent((enter: boolean) => {
    if (enter)
      adapted?.onOpenAutoFocus?.(
        createChangeEventDetails<'trigger-focus', Event>('trigger-focus')
      )
    else if (adapted?.onCloseAutoFocus)
      adapted.onCloseAutoFocus(createChangeEventDetails<'focus-out', Event>('focus-out'))
  })
  const ownsNativeFocus = open && !!adapted && !adapted.disableFocusScope
  React.useEffect(() => {
    if (!ownsNativeFocus) return
    focusOwner(true)
    return () => focusOwner(false)
  }, [ownsNativeFocus, focusOwner])
}

const hiddenSize = 10_000.1

// the re-established rngh root for a modal sheet (see modal branch below).
// GestureHandlerRootView does its own native touch interception and ignores
// pointerEvents, so it would block the whole app while the sheet sits closed
// but mounted. instead it stays full-width for correct child layout/measurement
// and collapses to 0 height when closed so it has no hit area.
const rnghRootStyleOpen = { width: '100%', height: '100%' } as const
const rnghRootStyleClosed = { width: '100%', height: 0 } as const

const SameStyleSheet = createRefComponent<View, SheetProps>(
  function SameStyleSheet(props, forwardedRef) {
    const parentSheet = React.useContext(ParentSheetContext)

    // live safe-area insets (notch / status bar). read here in the component
    // body — which renders INSIDE the app's SafeAreaProvider — so it is correct
    // even though a modal sheet's CONTENT is teleported out through the portal.
    // the keyboard-avoidance clamp below uses the top inset so a keyboard-shifted
    // sheet tops out at the notch instead of sliding under it. web has no native
    // safe-area context (CSS env() handles it) and uses the visual-viewport
    // offset instead.
    const safeAreaInsets = useSheetInsets()
    const safeAreaTopInset = isWeb ? 0 : (safeAreaInsets?.top ?? 0)

    const {
      transition,
      transitionConfig: transitionConfigProp,
      modal = false,
      zIndex = parentSheet.zIndex + 1,
      moveOnKeyboardChange = false,
      unmountChildrenWhenHidden = false,
      disableHideWhenClosed = false,
      portalProps,
      containerComponent: ContainerComponent = React.Fragment,
      onTransition,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledby,
    } = props

    const state = useSheetOpenState(props)
    const isListboxTarget = useSheetListboxTarget()
    const adapted = useAdaptedOverlay()
    const requestDismiss = useEvent((event?: KeyboardEvent) => {
      const details = createChangeEventDetails('escape-key', event, event?.target)
      adapted?.onEscapeKeyDown?.(details)
      if (!details.isCanceled) state.setOpen(false, details)
    })
    useSheetFocus(state.open, adapted)

    const providerProps = useSheetProviderProps(
      props,
      state,
      isWeb && !!adapted?.enableRemoveScroll && !adapted.alwaysDisable?.['remove-scroll']
    )
    const {
      frameSize,
      setFrameSize,
      dismissOnSnapToBottom,
      snapPoints,
      snapPointsMode,
      hasFit,
      position,
      setPosition,
      scrollBridge,
      screenSize,
      setMaxContentSize,
      maxSnapPoint,
    } = providerProps
    const { open, controller, isHidden } = state
    const openRef = React.useRef(open)
    openRef.current = open

    const connected = React.useRef(false)
    // Child hosts publish their first layout before the parent layout effect.
    const attachMeasuredHost = React.useCallback((node: unknown) => {
      if (node) connected.current = true
    }, [])
    const ref = useComposedRefs(
      forwardedRef,
      providerProps.contentRef as any,
      attachMeasuredHost
    )

    const animationDriver = useAnimationDriver()
    const reducedMotion = useReducedMotion()

    const transitionConfig = (() => {
      // explicit transitionConfig prop always takes precedence
      if (transitionConfigProp) {
        return transitionConfigProp
      }

      // the sheet drives its position through an animated number rather than a
      // style prop, so it resolves the authored transition itself. it goes
      // through the same grammar every driver and the compiler use, so a config
      // entry never means one thing here and another in a style prop. the raw
      // config is the wrong thing to spread: presets are authored as
      // `{ duration, bounce }` in milliseconds, and motion reads `duration` in
      // seconds.
      const resolved = transition
        ? getTransitionResolver()?.resolve(transition, {
            animations: animationDriver.animations,
          })
        : null
      const timing = resolved?.all?.timing
      if (!timing) return null
      if (timing.kind === 'timing') {
        return { type: 'timing', duration: timing.durationMs }
      }
      // stiffness/damping/mass is the spelling every spring driver takes, and
      // the resolver derives it from `{ duration, bounce }` when that is what
      // the config was written in
      return {
        type: 'spring',
        stiffness: timing.stiffness,
        damping: timing.damping,
        mass: timing.mass,
      }
    })()

    /**
     * This is a hacky workaround for native:
     */
    const [isShowingInnerSheet, onInnerSheet] = React.useState(false)
    // when using Gorhom portal (no teleport), inner sheets need to hide parent
    const shouldHideParentSheet =
      !isWeb && modal && isShowingInnerSheet && needsPortalRepropagation()

    const sheetInsideSheet = React.useContext(SheetInsideSheetContext)

    // keyboard state tracking — just tracks height/visibility, no position animation.
    // Position animation is handled via keyboard-adjusted positions below,
    // matching the react-native-actions-sheet pattern.
    const {
      keyboardHeight,
      viewportOffsetTop,
      isKeyboardVisible,
      dismissKeyboard,
      pauseKeyboardHandler,
      flushPendingHide,
    } = useKeyboardControllerSheet({
      enabled: Boolean(moveOnKeyboardChange),
    })

    // FIX: Store stable frameSize to prevent recalculation during exit animation
    const stableFrameSize = React.useRef(frameSize)

    React.useEffect(() => {
      // Only update stable size when sheet is open
      if (open && frameSize) {
        stableFrameSize.current = frameSize
      }
    }, [open, frameSize])

    // WEB keyboard frame freeze. on real iOS Safari opening the keyboard shrinks
    // the visual viewport AND innerHeight AND the measured layout, which would
    // re-derive screenSize/frameSize smaller, recompute the fit positions, and
    // fly the frame up then back down ("goes back down after the keyboard opens").
    // so we snapshot the pre-keyboard geometry — captured every render while the
    // keyboard is CLOSED, which dodges the open-transition race where a shrunk
    // onLayout lands before isKeyboardVisible flips — and use it for frame-size
    // math while the keyboard is open. the active snap position still shifts up
    // by the keyboard height, capped at the safe-area top; the scroll view gets
    // keyboardOccludedHeight padding for any tail left behind the keyboard.
    // this sheet is the kind the web keyboard frame freeze is designed for — a
    // fit-mode web sheet opted into keyboard handling. percent/constant sheets
    // keep the live geometry (their height isn't pinned, so a frozen frame
    // height would mismatch).
    const isWebKbSheet = isWeb && hasFit && moveOnKeyboardChange

    const isNativeKbFitSheet = !isWeb && hasFit && Boolean(moveOnKeyboardChange)
    const preKeyboardFrameSize = usePreKeyboardFrame(
      isNativeKbFitSheet,
      open,
      isKeyboardVisible,
      frameSize
    )

    // the space the snap positions are built against. WEB: the stable layout
    // viewport (document.documentElement.clientHeight), which the soft keyboard
    // never shrinks (unlike the measured screenSize / visualViewport). NATIVE:
    // the measured screenSize. activePositions shift up by keyboardHeight below
    // so a small fit sheet keeps its natural height and moves with the keyboard;
    // a tall fit sheet moves until capped at the safe-area top, leaving its tail
    // behind the keyboard for the ScrollView padding to expose.
    const [fitViewportHeight, setFitViewportHeight] = React.useState(0)
    const needsFitViewport = hasFit && (!isWeb || !modal || moveOnKeyboardChange)
    useIsomorphicLayoutEffect(() => {
      if (isWeb)
        return trackSheetViewport(needsFitViewport ? setFitViewportHeight : undefined)
      if (needsFitViewport) setFitViewportHeight(getStableViewportHeight())
    }, [needsFitViewport])
    const effScreenSize = isWebKbSheet ? fitViewportHeight : screenSize

    // use stableFrameSize when closing to prevent position jumps during the exit
    // animation; while open use the live frameSize.
    const effectiveFrameSize = open ? frameSize : stableFrameSize.current || frameSize

    const resolved = React.useMemo(
      () =>
        snapPoints.map((point) =>
          resolveSnapPoint(snapPointsMode, point, effScreenSize, effectiveFrameSize)
        ),
      [effScreenSize, effectiveFrameSize, snapPoints, snapPointsMode]
    )
    const positions = useSnapPositions(resolved)

    const [isDragging, setIsDragging_] = React.useState(false)

    // synchronous dragging ref — set BEFORE async state commits.
    // RNGH onBegin fires before keyboard hide event reaches JS,
    // so the ref is true by the time activePositions memo re-evaluates.
    // Also controls pauseKeyboardHandler to freeze keyboard state during drag.
    const isDraggingRef = React.useRef(false)
    const dismissedKeyboardDuringDrag = React.useRef(false)
    const setIsDragging = React.useCallback(
      (val: boolean) => {
        isDraggingRef.current = val
        pauseKeyboardHandler.current = val
        setIsDragging_(val)
        // when drag ends, flush any keyboard hide that was suppressed during drag
        // so isKeyboardVisible/keyboardHeight reflect actual state
        if (!val) {
          if (!isWeb) dismissedKeyboardDuringDrag.current = false
          flushPendingHide()
        }
      },
      [pauseKeyboardHandler, flushPendingHide]
    )

    useIsomorphicLayoutEffect(() => {
      if (!isWeb || !isDragging) return
      return suspendSheetSelection()
    }, [isDragging])

    // keyboard-adjusted snap positions.
    //
    // WEB + NATIVE: shift snap points up by keyboard height, capped at the
    // safe-area top inset. web fit sheets keep their frozen pre-keyboard height
    // and add bottom spacer padding when the safe-area cap leaves a hidden tail.
    //
    // IMPORTANT: frozen during drag to prevent gesture handler recreation —
    // when a TextInput blurs mid-drag the keyboard state would otherwise revert
    // and recreate the gesture useMemo, cancelling the active drag.
    const activePositionsRef = React.useRef(positions)
    const activePositions = React.useMemo(() => {
      if (isDragging || isDraggingRef.current) return activePositionsRef.current

      let result: number[]

      if (!isKeyboardVisible || keyboardHeight <= 0) {
        result = positions
      } else {
        result = positions.map((p) =>
          getKeyboardAdjustedSheetY({
            sheetY: p,
            screenSize: effScreenSize,
            isKeyboardVisible,
            keyboardHeight,
            shouldTranslate: true,
            safeAreaTop: viewportOffsetTop ?? safeAreaTopInset,
          })
        )
      }
      activePositionsRef.current = result
      return result
    }, [
      positions,
      isKeyboardVisible,
      keyboardHeight,
      effScreenSize,
      isDragging,
      safeAreaTopInset,
      viewportOffsetTop,
    ])

    // bottom spacer for the part of the sheet hidden by the keyboard after the
    // keyboard translation and safe-area clamping. if a small sheet fits above
    // the keyboard this is 0; if a tall sheet is capped at the safe-area top, the
    // spacer makes the remaining hidden tail scrollable.
    const keyboardOccludedHeight = getKeyboardOccludedHeight({
      frameSize: effectiveFrameSize,
      isKeyboardVisible,
      keyboardHeight,
      screenSize: effScreenSize,
      sheetY: position >= 0 ? activePositions[position] : undefined,
    })

    // Native freezes the sheet surface. On web the scroll view needs to
    // override a window-derived maxHeight as the visual viewport shrinks.
    const keyboardStableFrameHeight =
      isWebKbSheet && isKeyboardVisible && frameSize > 0
        ? frameSize
        : isNativeKbFitSheet &&
            isKeyboardVisible &&
            preKeyboardFrameSize &&
            preKeyboardFrameSize.current > 0
          ? preKeyboardFrameSize.current
          : 0

    const AnimatedView = (animationDriver.View ??
      ThestralUIView) as React.ComponentType<any>

    useIsomorphicLayoutEffect(() => {
      if (!(sheetInsideSheet && open)) return
      sheetInsideSheet(true)
      return () => {
        sheetInsideSheet(false)
      }
    }, [sheetInsideSheet, open])

    const nextParentContext = React.useMemo(
      () => ({
        zIndex,
      }),
      [zIndex]
    )

    const isMounted = useDidFinishSSR()
    const startPosition = isMounted && screenSize ? screenSize : hiddenSize
    const animatedNumber = useAnimatedNumber(startPosition)
    const at = React.useRef(startPosition)
    const hasntMeasured = at.current === hiddenSize
    const [disableAnimation, setDisableAnimation] = useState(hasntMeasured)

    // use skipNextAnimation signal from controller (set when adapt handoff occurs)
    const skipAdaptAnimation = React.useRef(false)
    if (controller?.skipNextAnimation) {
      skipAdaptAnimation.current = true
    }

    const hasScrollView = React.useRef(false)

    // snap index of the last animated move, so a transition can be classified
    // as open (from closed), snap (between snap points), or close.
    const lastPositionIndexRef = React.useRef(-1)
    // the in-flight transition, so a superseding move reports it interrupted.
    const pendingTransitionRef = React.useRef<{
      cause: SheetTransitionCause
      position: number
    } | null>(null)

    const emitTransition = useEvent(
      (
        phase: 'start' | 'end',
        event: { cause: SheetTransitionCause; position: number },
        finished?: boolean
      ) => {
        const e: SheetTransitionEvent = {
          phase,
          cause: event.cause,
          position: event.position,
        }
        if (phase === 'end') e.finished = finished
        onTransition?.(e)
        controller?.onTransition?.(e)
      }
    )

    // true once a close animation has fully completed, until the next move
    // starts. a sheet parked past the viewport (the web high-water close target)
    // can then open from the visible edge; a reversal mid-close never can.
    const isParkedClosedRef = React.useRef(false)

    const syncAnimatedPosition = useEvent((value: number) => {
      at.current = value
      scrollBridge.paneY = value

      // update isAtTop for scroll enable/disable. activePositions[0] is the
      // top snap point (keyboard-adjusted minY).
      const minY = activePositions[0]
      const wasAtTop = scrollBridge.isAtTop
      const nowAtTop = value <= minY + 5
      if (wasAtTop === nowAtTop) return

      scrollBridge.isAtTop = nowAtTop
      if (nowAtTop) {
        if (!isWeb && scrollBridge.lockScrollAtTop) {
          if (scrollBridge.y > 0) {
            scrollBridge.forceScrollTo?.(0)
            scrollBridge.y = 0
          }
          scrollBridge.scrollLockY = 0
          scrollBridge.setScrollEnabled?.(false, 0)
          return
        }
        // if scroll drifted during drag (e.g. fast swipe from position 1),
        // reset it to 0 before enabling free scroll.
        if (scrollBridge.y > 0) {
          scrollBridge.forceScrollTo?.(0)
          scrollBridge.y = 0
        }
        scrollBridge.scrollLockY = undefined
        scrollBridge.setScrollEnabled?.(true)
      } else {
        scrollBridge.scrollLockY = 0
        scrollBridge.setScrollEnabled?.(false)
      }
    })

    const setAnimatedPositionDirect = useEvent((value: number) => {
      // Both native pan implementations get here only when the sheet owns
      // the movement. Scrolling content and tapping another input keep focus.
      if (
        !isWeb &&
        isKeyboardVisible &&
        value > at.current &&
        !dismissedKeyboardDuringDrag.current
      ) {
        dismissedKeyboardDuringDrag.current = true
        dismissKeyboard()
      }
      syncAnimatedPosition(value)
      animatedNumber.setValue(value, { type: 'direct' })
    })

    const getAnimatedPosition = useEvent(() => {
      const value = animatedNumber.getValue()
      syncAnimatedPosition(value)
      return value
    })

    const stopSpring = useEvent(() => {
      animatedNumber.stop()
      if (scrollBridge.onFinishAnimate) {
        scrollBridge.onFinishAnimate()
        scrollBridge.onFinishAnimate = undefined
      }
    })

    const interruptMotion = useEvent(() => {
      const pending = pendingTransitionRef.current
      if (!pending) return
      pendingTransitionRef.current = null
      // The interrupted target still needs to be applied on reveal.
      at.current = NaN
      stopSpring()
      emitTransition('end', pending, false)
    })

    useIsomorphicLayoutEffect(() => {
      connected.current = true
      if (isDraggingRef.current) {
        setIsDragging(false)
        scrollBridge.setParentDragging(false)
      }
      return () => {
        connected.current = false
        interruptMotion()
      }
    }, [interruptMotion, setIsDragging, scrollBridge])

    const animateTo = useEvent((position: number, animationOverride?: any) => {
      if (frameSize === 0) return

      // use effScreenSize (the frozen anchor space the positions were built in) for
      // the off-screen/close target too, so a close while the keyboard is still up
      // animates fully out instead of to a mismatched live screenSize.
      //
      // web: clear the maximum the viewport can ever reveal, not just the current
      // layout viewport. iOS Safari retracts its chrome on scroll and exposes area
      // below the current viewport, so a sheet parked at effScreenSize would peek
      // back in as the page scrolls. getMaxViewportHeight floors the target past
      // anything Safari can expose.
      const closeTarget = isWeb
        ? Math.max(effScreenSize, getMaxViewportHeight())
        : effScreenSize
      // dismissOnSnapToBottom appends an offscreen snap point. Gesture release
      // calls setPosition(dismissIndex) and animateTo(dismissIndex) in the same
      // event, before React commits open=false and turns the provider position
      // into -1. Treat that synthetic snap as close here so its in-flight
      // callback owns display-none hiding and the Adapt presence handoff.
      const isDismissPosition =
        dismissOnSnapToBottom && position === activePositions.length - 1
      const isOpenAnimation = position !== -1 && !isHidden && !isDismissPosition
      const toValue = isOpenAnimation ? activePositions[position] : closeTarget

      if (at.current === toValue) {
        // a drag can land exactly on the synthetic dismiss point. there is no
        // remaining distance to animate, but it is still a completed close and
        // must release the same lifecycle consumers as an animated dismissal.
        if (isDismissPosition) {
          if (pendingTransitionRef.current) {
            emitTransition('end', pendingTransitionRef.current, false)
            pendingTransitionRef.current = null
          }
          stopSpring()
          const event = { cause: 'close' as const, position: toValue }
          lastPositionIndexRef.current = -1
          emitTransition('start', event)
          syncAnimatedPosition(toValue)
          isParkedClosedRef.current = true
          setIsFullyClosed(true)
          emitTransition('end', event, true)
        }
        return
      }

      const from = at.current
      at.current = toValue

      const cause: SheetTransitionCause = !isOpenAnimation
        ? 'close'
        : lastPositionIndexRef.current < 0
          ? 'open'
          : 'snap'
      lastPositionIndexRef.current = isOpenAnimation ? position : -1
      const event = { cause, position: toValue }

      // a new move supersedes any in-flight one: report it interrupted
      if (pendingTransitionRef.current) {
        emitTransition('end', pendingTransitionRef.current, false)
        pendingTransitionRef.current = null
      }

      stopSpring()

      // web: a fully closed sheet is parked at the high-water close target, past
      // the visible viewport. opening from there spends its first frames
      // travelling out of sight, so start at the visible edge instead.
      const wasParkedClosed = isParkedClosedRef.current
      isParkedClosedRef.current = false
      if (isWeb && isOpenAnimation && wasParkedClosed) {
        const visibleEdge = getVisibleViewportHeight()
        if (from > visibleEdge) animatedNumber.setValue(visibleEdge, { type: 'direct' })
      }

      const animationCompleteCallback = () => {
        // a newer animateTo supersedes this one: drivers still fire the owed
        // completion callback when a new setValue replaces an in-flight one.
        // the sheet has already retargeted at.current, so syncing it back to
        // this stale toValue would make the next animateTo to this position
        // no-op (at === toValue) while the dom sits somewhere else — on web
        // that leaves a reopened sheet parked offscreen at its close target.
        // it would also null out the superseding move's pending transition
        // and double-emit a completed end for an already-interrupted event.
        if (pendingTransitionRef.current !== event || at.current !== toValue) return
        syncAnimatedPosition(toValue)
        pendingTransitionRef.current = null
        // use openRef (live) not open (stale closure) — if the sheet was
        // reopened before this callback fires (e.g. cancelled close animation),
        // we must not hide it
        if (!isOpenAnimation && !openRef.current) {
          isParkedClosedRef.current = true
          setIsFullyClosed(true)
        }
        emitTransition('end', event, true)
      }

      pendingTransitionRef.current = event
      emitTransition('start', event)

      // UIKit hit-tests moving options at their model frames, which can be ahead
      // of the rows on screen. Open an unconfigured iOS picker at its detent.
      const directEntry =
        process.env.THESTRALUI_TARGET === 'native' &&
        isListboxTarget &&
        cause === 'open' &&
        !transition &&
        !transitionConfigProp
      if (skipAdaptAnimation.current || reducedMotion || directEntry) {
        skipAdaptAnimation.current = false
        animatedNumber.setValue(
          toValue,
          reducedMotion || directEntry
            ? { type: 'direct' }
            : { type: 'timing', duration: 0 },
          animationCompleteCallback
        )
        return
      }

      const resolvedConfig = animationOverride || {
        type: 'spring',
        ...transitionConfig,
      }

      // the sheet position spring moves hundreds of px. the spring drivers'
      // default rest detection is tuned for tiny values (react-native Animated:
      // 0.001px thresholds; reanimated 4: relative energyThreshold 6e-9), so for
      // a sheet-sized move completion would fire 1.4-1.7s after the animation is
      // visually done. these px-sized rest thresholds make close-complete prompt
      // (~0.5-0.8s), which is what now drives display:none hiding and the Adapt
      // presence release (no timers). user config still wins via spread order;
      // each driver ignores the other driver's keys.
      const springConfig =
        !resolvedConfig.type || resolvedConfig.type === 'spring'
          ? {
              // react-native Animated (absolute px)
              restDisplacementThreshold: 1,
              restSpeedThreshold: 10,
              // reanimated 4 (relative energy): ~0.3% of travel amplitude
              energyThreshold: 1e-5,
              ...resolvedConfig,
            }
          : resolvedConfig

      // At the viewport edge a fitted dialog has no room for spring overshoot.
      // Use its first arrival time, bounded by one undamped period for springs
      // that approach critical damping. Other detents retain the authored motion.
      if (isWeb && modal && hasFit && toValue === 0 && springConfig.type === 'spring') {
        const mass = springConfig.mass ?? 1
        const frequency = Math.sqrt((springConfig.stiffness ?? 100) / mass)
        const ratio = (springConfig.damping ?? 10) / (2 * mass * frequency)
        if (ratio >= 0 && ratio < 1) {
          const firstArrival = Math.acos(-ratio) / Math.sqrt(1 - ratio * ratio)
          const duration = (1000 * Math.min(2 * Math.PI, firstArrival)) / frequency
          animatedNumber.setValue(
            toValue,
            { type: 'timing', duration },
            animationCompleteCallback
          )
          return
        }
      }
      animatedNumber.setValue(toValue, springConfig, animationCompleteCallback)
    })

    const previousOpen = React.useRef(open)
    useIsomorphicLayoutEffect(() => {
      const didClose = previousOpen.current && !open
      previousOpen.current = open
      if (isWeb && didClose && (!frameSize || !screenSize)) {
        // A hidden or not-yet-laid-out host has no distance to animate. Its
        // overlay still owns its own exit and releases the modal independently.
        interruptMotion()
        lastPositionIndexRef.current = -1
        const exit = {
          cause: 'close' as const,
          position: isWeb ? getMaxViewportHeight() : screenSize,
        }
        emitTransition('start', exit)
        setIsFullyClosed(true)
        emitTransition('end', exit, true)
        return
      }
      // we need to do a *three* step process for the css driver
      // first render off screen for ssr safety (hiddenSize)
      // then render to bottom of screen without animation (screenSize)
      // then add the animation as it animates from screenSize to position

      if (hasntMeasured && screenSize && frameSize) {
        at.current = screenSize
        // jump without waiting on a driver completion callback: drivers can drop
        // onFinish (lost UI/JS hop under load) and the sheet would stay parked
        // offscreen behind its overlay forever
        animatedNumber.setValue(screenSize, { type: 'direct' })
        syncAnimatedPosition(screenSize)
      }

      if (disableAnimation) {
        if (!screenSize || !frameSize) return
        const timer = setTimeout(() => setDisableAnimation(false), 10)
        return () => clearTimeout(timer)
      }

      // never fight an active drag: the gesture owns the animated position. on
      // web the AnimatedView's onLayout re-fires with sub-pixel jitter as the
      // frame translates (frameSize 499.99996 <-> 500.00003), and since frameSize
      // is a dep of this effect that would re-run it mid-pull and snap the sheet
      // back to its resting snap point. read the live ref so drag-end (which the
      // reconcile-after-drag effect handles) isn't gated by stale deps.
      if (isDraggingRef.current) {
        return
      }

      if (!frameSize || !screenSize || isHidden || (hasntMeasured && !open)) {
        return
      }

      // finally, animate
      animateTo(position)

      // reset scroll bridge
      if (position === -1) {
        scrollBridge.scrollLock = false
        scrollBridge.scrollStartY = -1
      }

      // set initial isAtTop state when sheet opens
      // position 0 = top snap point, so isAtTop = true
      if (open && position >= 0) {
        const isTopPosition = position === 0
        scrollBridge.isAtTop = isTopPosition
        if (isTopPosition) {
          scrollBridge.scrollLockY = undefined
          scrollBridge.setScrollEnabled?.(true)
        } else {
          scrollBridge.scrollLockY = 0
          scrollBridge.setScrollEnabled?.(false)
        }
      }
      // NOTE: effScreenSize/effectiveFrameSize are intentionally NOT deps. With the
      // spacer approach the frame's position target is frozen across keyboard
      // open/close (same stable baseline), so it must NOT re-animate — keyboard
      // avoidance is the bottom spacer + scroll, not a frame move.
    }, [hasntMeasured, disableAnimation, isHidden, frameSize, screenSize, open, position])

    const disableDrag = props.disableDrag ?? controller?.disableDrag
    useThemeName()

    // the drag surface turns this into a PanResponder. it is built here because
    // the handlers close over the sheet's live drag state and the scroll bridge.
    const keyboardVisibleOnRelease = useEvent(() => isKeyboardVisible)
    const panConfig = React.useMemo((): PanResponderConfig | null => {
      if (disableDrag) return null
      if (!frameSize) return null
      if (isShowingInnerSheet) return null

      // use keyboard-adjusted positions (matches the RNGH path): when the
      // keyboard is open the sheet sits at activePositions[0], so clamping drags
      // against the un-adjusted positions[0] would rubber-band the sheet down to
      // near the bottom on any drag.
      const minY = activePositions[0]
      scrollBridge.paneMinY = minY
      let startY = at.current

      const release = ({ vy }: { dragAt: number; vy: number }) => {
        scrollBridge.setParentDragging(false)
        if (scrollBridge.scrollLock) {
          return
        }

        isExternalDrag = false
        setIsDragging(false)
        // use the actual current animated position rather than dragAt + startY.
        // after mid-gesture handoffs (pan→scroll→pan), startY can be stale
        // causing the computed position to be wildly wrong (triggering dismiss).
        const currentPos = at.current
        // vy goes up to about 4 at most (+ is down, - is up)
        const end = currentPos + frameSize * vy * 0.2

        const closestPoint = getSheetReleasePosition({
          positions: activePositions,
          projectedEnd: end,
          currentPosition: currentPos,
          frameSize,
          dismissOnSnapToBottom,
          snapPointsMode,
          isKeyboardVisible: keyboardVisibleOnRelease(),
          isWeb,
        })

        // have to call both because state may not change but need to snap back
        setPosition(closestPoint)
        animateTo(closestPoint)
      }

      const finish = (_e: GestureResponderEvent, state: PanResponderGestureState) => {
        release({
          vy: state.vy,
          dragAt: state.dy,
        })
      }

      const onMoveShouldSet = (
        e: GestureResponderEvent,
        { dy }: PanResponderGestureState
      ): boolean => {
        function getShouldSet() {
          // if dragging handle always allow:
          if (e.target === providerProps.handleRef.current) {
            return true
          }

          // touch is on the ScrollView node — the web scroll-view gesture hook
          // owns it and drives drag/release through scrollBridge directly (it
          // re-baselines via scrollBridge.startPanDrag on each pan handoff). if
          // we also granted here, the PanResponder would set the animated
          // position from a second, differently-based offset every move and the
          // sheet would jitter/jump. defer entirely to the hook.
          if (scrollBridge.scrollNodeTouched) {
            return false
          }

          if (scrollBridge.hasScrollableContent === true) {
            if (scrollBridge.scrollLock || scrollBridge.y !== 0) return false
            // Keep an upward drag with the ScrollView while the sheet is near its top.
            if (
              dy < 0 &&
              hasScrollView.current &&
              scrollBridge.paneY - 5 <= scrollBridge.paneMinY
            )
              return false
          }

          // we could do some detection of other touchables and cancel here..
          return Math.abs(dy) > 10
        }

        const granted = getShouldSet()

        if (granted) {
          scrollBridge.setParentDragging(true)
        }

        return granted
      }

      const grant = () => {
        setIsDragging(true)
        stopSpring()
        startY = getAnimatedPosition()
      }

      let isExternalDrag = false

      // re-baseline a pan drag to the current animated position. the web
      // scroll-view hook calls this on every transition INTO pan ownership
      // (including handoffs back from scroll), so its panDragOffset — which it
      // resets to 0 at each pan entry — is measured from where the sheet
      // actually is now, not from where the gesture first grabbed it. without
      // this the sheet would jump to a stale origin on a scroll→pan handoff.
      scrollBridge.startPanDrag = () => {
        isExternalDrag = true
        grant()
      }

      scrollBridge.drag = (dy) => {
        if (!isExternalDrag || !isDraggingRef.current) {
          isExternalDrag = true
          grant()
        }
        const to = dy + startY
        setAnimatedPositionDirect(resisted(to, minY))
      }

      scrollBridge.release = release

      // direct snap to position without release calculation (for handoff cases)
      scrollBridge.snapToPosition = (positionIndex: number) => {
        isExternalDrag = false
        setIsDragging(false)
        setPosition(positionIndex)
        animateTo(positionIndex)
      }

      return {
        onMoveShouldSetPanResponder: onMoveShouldSet,
        // once we own the drag, don't yield it to another responder
        // (re-renders during the drag were cooperatively terminating it under
        // load, killing the gesture mid-drag)
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: grant,
        onPanResponderMove: (_e, { dy }) => {
          const to = resisted(dy + startY, minY)

          // handles the case where you hand off back and forth more than once
          scrollBridge.setParentDragging(!(to <= minY))

          setAnimatedPositionDirect(to)
        },
        // Web sends End for every contact, followed by Release or Terminate
        // when the gesture finishes. Only the latter should settle the sheet.
        onPanResponderEnd: isWeb ? undefined : finish,
        onPanResponderTerminate: finish,
        onPanResponderRelease: finish,
      }
    }, [
      disableDrag,
      isShowingInnerSheet,
      animateTo,
      frameSize,
      activePositions,
      setPosition,
      dismissOnSnapToBottom,
      snapPointsMode,
      keyboardVisibleOnRelease,
      providerProps.handleRef,
      scrollBridge,
      stopSpring,
      getAnimatedPosition,
      setAnimatedPositionDirect,
      setIsDragging,
    ])

    // animate to the current keyboard-adjusted position when the keyboard state
    // changes. activePositions shift the frame up by keyboardHeight, capped at
    // the safe-area top; tall web fit sheets keep a frozen height and gain scroll
    // padding for whatever tail remains behind the keyboard.
    const followKeyboard = useEvent(() => {
      if (isDragging || isHidden || !open || disableAnimation) return
      if (!frameSize || !screenSize) return
      // timing animation matches the iOS keyboard animation (~250ms)
      animateTo(position, { type: 'timing', duration: 250 })
    })
    React.useEffect(followKeyboard, [followKeyboard, isKeyboardVisible, keyboardHeight])

    // reconcile position after drag ends — if keyboard dismissed during drag
    // (e.g., input blur), activePositions reverted but onEnd used frozen positions
    // for snap index. This effect ensures the sheet animates to the correct
    // non-keyboard-adjusted position for the chosen snap index.
    const wasDragging = React.useRef(false)
    React.useEffect(() => {
      const released = wasDragging.current && !isDragging
      wasDragging.current = isDragging
      if (released && frameSize && screenSize && !isHidden && open) animateTo(position)
    }, [isDragging, frameSize, screenSize, isHidden, open, position, animateTo])

    // A hidden sheet still hears the keyboard events of unrelated editors.
    const previouslyOpen = React.useRef(open)
    React.useEffect(() => {
      const closing = previouslyOpen.current && !open
      previouslyOpen.current = open
      if (closing && isKeyboardVisible) {
        dismissKeyboard()
        // if the sheet was closed mid-drag the keyboard-hide handler was paused
        // and a hide could be left pending — clear it so isKeyboardVisible can't
        // stick true after the sheet is gone. (no-op for a normal close.)
        pauseKeyboardHandler.current = false
        flushPendingHide()
      }
    }, [open, isKeyboardVisible, pauseKeyboardHandler, flushPendingHide, dismissKeyboard])

    const escapeOrder = React.useMemo(
      () => (isWeb && modal && open ? nextDismissalOrder() : 0),
      [modal, open]
    )
    const contentRef = providerProps.contentRef
    React.useEffect(() => {
      if (!isWeb || !escapeOrder || shouldHideParentSheet) return
      const { doc, listen } = sheetEscapeTarget(contentRef.current)
      const unregister = registerDismissal(doc, escapeOrder)
      const release = listen((event) => {
        if (
          event.key === 'Escape' &&
          !event.defaultPrevented &&
          !event.isComposing &&
          event.keyCode !== 229 &&
          ownsDismissal(doc, escapeOrder)
        ) {
          event.preventDefault()
          requestDismiss(event)
        }
      })
      return () => {
        unregister()
        release()
      }
    }, [escapeOrder, contentRef, shouldHideParentSheet, requestDismiss])

    // Web owns the PanResponder in SheetDragSurface. The scroll view
    // still needs a stable ref, but none of the native pan callbacks.
    const useSheetPan = isWeb
      ? useWebSheetPan
      : function useNativeSheetPan() {
          return useGestureHandlerPan({
            positions: activePositions,
            frameSize,
            setPosition,
            animateTo,
            stopSpring,
            scrollBridge,
            setIsDragging,
            getCurrentPosition: getAnimatedPosition,
            resisted,
            disableDrag,
            isShowingInnerSheet,
            // directly set the animated value for smooth dragging
            setAnimatedPosition: setAnimatedPositionDirect,
            dismissOnSnapToBottom,
            snapPointsMode,
            isKeyboardVisible,
            pauseKeyboardHandler,
          })
        }
    const { panGestureRef, ...nativeGesture } = useSheetPan()

    // ignore any layout measured while the soft keyboard is up (web +
    // moveOnKeyboardChange): the visual viewport (which RN's web layout follows)
    // shrinks, so the height would be the collapsed sheet — keeping it would
    // recompute the fit anchor and fly the frame. a LIVE DOM check, NOT the
    // isKeyboardVisible React state, is required: the state lags the resize, so
    // the first shrunk onLayout lands before the flag flips. holding the measured
    // size keeps the fit geometry stable while the frame translates with the kb.
    const ignoreLayoutForKeyboard = useEvent(
      () =>
        isWeb &&
        moveOnKeyboardChange &&
        getWebKeyboardResizeHeight() >= MIN_KEYBOARD_HEIGHT
    )

    const handleAnimationViewLayout = useEvent((e: LayoutChangeEvent) => {
      if (!connected.current) return
      // don't update frameSize during exit animation to prevent position jumps
      if (!open && stableFrameSize.current !== 0) {
        return
      }

      const layoutHeight = e.nativeEvent?.layout.height
      // drop a layout measured while the keyboard is up: on older iOS the web
      // viewport shrinks and the frame would resize. keep the pre-keyboard frame
      // height so the web frame translates without resizing.
      // exception: if we have no frame height yet (sheet opened with the keyboard
      // already up), accept it so the sheet can appear at all.
      if (ignoreLayoutForKeyboard() && frameSize > 0) return

      // avoid bugs where it grows forever for whatever reason
      // For inline mode (non-modal), don't cap at window height - use actual layout
      const next = modal
        ? Math.min(layoutHeight, getStableViewportHeight())
        : layoutHeight
      if (!next) return
      // round: web onLayout reports sub-pixel heights (e.g. 499.99996) that jitter
      // frame to frame as the view transforms; the raw float would re-fire every
      // effect that depends on frameSize on each drag move.
      // Native measurements are already snapped to physical pixels. Rounding
      // again in dp can enlarge the inferred percentage viewport.
      setFrameSize(isWeb ? Math.round(next) : next)
    })

    const handleMaxContentViewLayout = React.useCallback(
      (e: LayoutChangeEvent) => {
        if (!connected.current) return
        // keep maxContentSize at the full pre-keyboard viewport: drop layouts
        // measured while the keyboard is up (the shrunk viewport), unless we have
        // none yet (keyboard-already-up open).
        if (ignoreLayoutForKeyboard() && screenSize > 0) return
        // avoid bugs where it grows forever for whatever reason
        const viewport = getStableViewportHeight()
        if (!isWeb && hasFit) setFitViewportHeight(viewport)
        const next = Math.min(e.nativeEvent?.layout.height, viewport)
        if (!next) return
        // round to avoid sub-pixel churn re-firing size-dependent effects
        setMaxContentSize(Math.round(next))
      },
      [hasFit, ignoreLayoutForKeyboard, screenSize, setMaxContentSize]
    )

    const getAnimatedNumberStyle = React.useCallback(
      (val: number) => {
        'worklet'
        const translateY = frameSize === 0 ? hiddenSize : val

        return {
          transform: [{ translateY }],
        }
      },
      [frameSize]
    )

    const animatedStyle = useAnimatedNumberStyle(animatedNumber, getAnimatedNumberStyle)

    // a fully-closed sheet is hidden with display:none (set from the
    // close-complete transition event) so it never overlaps the page when
    // resizing quickly on web. it starts NOT hidden — the frame must be laid
    // out to measure its size (display:none has no layout box, so hiding before
    // the first measurement would leave frameSize/screenSize at 0). it un-hides
    // synchronously in render on re-open, before layout, keeping the retained
    // frame size. the closed-but-never-opened frame stays off screen via its
    // translateY, so leaving it laid out is not visible.
    const [isFullyClosed, setIsFullyClosed] = React.useState(false)
    if (open && isFullyClosed) {
      setIsFullyClosed(false)
    }
    // The frame and overlay have independent transitions. Hiding the web portal
    // while its overlay is fading can make WebKit retarget opacity mid-exit.
    const [mountedOverlayCount, setMountedOverlayCount] = React.useState(0)
    const registerOverlay = React.useCallback(() => {
      if (!isWeb || !modal) return
      setMountedOverlayCount((count) => count + 1)
      return () => setMountedOverlayCount((count) => count - 1)
    }, [modal])
    const exitFinished = isFullyClosed && mountedOverlayCount === 0
    // The initially closed frame still needs layout, but its portal starts hidden.
    const hasEverOpened = React.useRef(open)
    if (open) {
      hasEverOpened.current = true
    }
    const isVisuallyActive = open || (hasEverOpened.current && !exitFinished)
    // shouldHideParentSheet (a nested sheet on native gorhom) hides the parent
    // immediately; disableHideWhenClosed opts the closed wrapper out of hiding
    // but never overrides the nested-sheet hide.
    const applyHidden = shouldHideParentSheet || (isFullyClosed && !disableHideWhenClosed)
    const hideFromReader = !open || shouldHideParentSheet
    const hideInlineContent = !isWeb && !modal && hideFromReader

    const forcedContentHeight = hasFit
      ? undefined
      : snapPointsMode === 'percent'
        ? // Use dvh for modal (viewport-relative), % for inline (container-relative)
          `${maxSnapPoint}${isWeb ? (modal ? 'dvh' : '%') : '%'}`
        : maxSnapPoint

    // The measured frame includes the safe-area padding and any fixed rows.
    // Hold that height on the outer surface so Yoga leaves the scroll view
    // only the remaining space when keyboard occlusion padding is added.
    const surfaceHeight =
      !isWeb && hasScrollView.current && keyboardStableFrameHeight > 0
        ? keyboardStableFrameHeight
        : forcedContentHeight

    // Bound the whole fitted sheet, including its header and any siblings of the scroll view.
    const fitMaxHeight =
      hasFit && screenSize > 0
        ? isWeb && modal
          ? `calc(${screenSize}px - env(safe-area-inset-top, 0px))`
          : Math.min(screenSize, fitViewportHeight - safeAreaTopInset)
        : undefined

    const setHasScrollView = React.useCallback((val: boolean) => {
      hasScrollView.current = val
    }, [])

    // publish the live animated position so user code can build drag-linked
    // effects (e.g. an overlay fade) via Sheet.useAnimatedPosition(). positions
    // are the resolved px offsets matching snapPoints order; minY is topmost.
    const animatedPositionValue = React.useMemo(
      () => ({
        value: animatedNumber,
        screenSize: effScreenSize,
        frameSize,
        snapOffsets: activePositions,
        minY: activePositions[0] ?? 0,
      }),
      [animatedNumber, effScreenSize, frameSize, activePositions]
    )

    const [overlayChildren, animatedChildren] = React.useMemo(
      () => partitionSheetChildren(props.children),
      [props.children]
    )
    let contents = (
      <LayoutMeasurementController disable={!open}>
        <ParentSheetContext.Provider value={nextParentContext}>
          <SheetProvider
            {...providerProps}
            keyboardOccludedHeight={keyboardOccludedHeight}
            isKeyboardVisible={isKeyboardVisible}
            keyboardStableFrameHeight={keyboardStableFrameHeight}
            setHasScrollView={setHasScrollView}
          >
            <SheetPanGestureRefContext.Provider value={panGestureRef}>
              <SheetAnimatedPositionContext.Provider value={animatedPositionValue}>
                <SheetOverlayLayerContext.Provider value={registerOverlay}>
                  <AnimatePresence custom={{ open }}>
                    {shouldHideParentSheet || !open ? null : overlayChildren}
                  </AnimatePresence>
                </SheetOverlayLayerContext.Provider>

                {snapPointsMode !== 'percent' && (
                  <ThestralUIView
                    opacity={0}
                    position="absolute"
                    inset={0}
                    pointerEvents="none"
                    ref={attachMeasuredHost}
                    onLayout={handleMaxContentViewLayout}
                  />
                )}

                <AnimatedView
                  ref={ref}
                  id={adapted?.id}
                  role={adapted?.role ?? (isWeb && modal ? 'dialog' : undefined)}
                  aria-hidden={isWeb && hideFromReader ? true : undefined}
                  {...(isWeb && !modal && hideFromReader && { inert: true })}
                  aria-modal={isWeb && modal ? true : undefined}
                  aria-label={
                    (isWeb && modal ? ariaLabel : undefined) ??
                    adapted?.['aria-label'] ??
                    adapted?.accessibilityLabel
                  }
                  aria-labelledby={
                    (isWeb && modal ? ariaLabelledby : undefined) ??
                    adapted?.['aria-labelledby']
                  }
                  aria-describedby={adapted?.['aria-describedby']}
                  {...(isWeb &&
                    (adapted?.onFocusOutside || adapted?.onInteractOutside) && {
                      onBlur: (event: React.FocusEvent<React.ComponentRef<'span'>>) => {
                        if (
                          !event.relatedTarget ||
                          sheetContains(event.currentTarget, event.relatedTarget)
                        )
                          return
                        const details = createChangeEventDetails(
                          'focus-out',
                          event.nativeEvent,
                          event.relatedTarget,
                          { interaction: 'focus' as const }
                        )
                        adapted.onFocusOutside?.(details)
                        adapted.onInteractOutside?.(details)
                      },
                    })}
                  {...(!isWeb && {
                    accessibilityElementsHidden: hideInlineContent || undefined,
                    importantForAccessibility: hideInlineContent
                      ? ('no-hide-descendants' as const)
                      : undefined,
                  })}
                  onLayout={handleAnimationViewLayout}
                  // CSS and Motion drivers attach their transitions to this host.
                  transition={isDragging || disableAnimation ? null : transition}
                  disableClassName
                  style={[
                    {
                      position: 'absolute',
                      zIndex,
                      width: '100%',
                      height: surfaceHeight,
                      minHeight: forcedContentHeight,
                      maxHeight: fitMaxHeight,
                      ...(applyHidden && { display: 'none' }),
                      ...((shouldHideParentSheet || !open) && {
                        pointerEvents: 'none',
                      }),
                    },
                    animatedStyle,
                  ]}
                >
                  <SheetDragSurface {...nativeGesture} panConfig={panConfig}>
                    {animatedChildren}
                  </SheetDragSurface>
                </AnimatedView>
              </SheetAnimatedPositionContext.Provider>
            </SheetPanGestureRefContext.Provider>
          </SheetProvider>
        </ParentSheetContext.Provider>
      </LayoutMeasurementController>
    )

    const adaptContext = usePortalAdapt()
    if (
      adaptContext &&
      process.env.THESTRALUI_TARGET === 'native' &&
      needsPortalRepropagation()
    ) {
      contents = (
        <ProvideAdaptContext {...adaptContext}>
          {/* re-propagate safe-area insets across the teleport: the sheet content
              renders at the portal host, OUTSIDE the app's SafeAreaProvider, so
              without this useSafeAreaInsets() inside the sheet reads 0. */}
          <SafeAreaInsetsContext.Provider value={safeAreaInsets}>
            {contents}
          </SafeAreaInsetsContext.Provider>
        </ProvideAdaptContext>
      )
    }

    // start mounted so we get an accurate measurement the first time
    // The native fallback measures its first frame before opening. A web modal can
    // measure on entry and keep inactive route controls out of the document.
    const shouldMountChildren =
      !unmountChildrenWhenHidden || (isWeb ? isVisuallyActive : !exitFinished)

    if (modal) {
      // an empty portal still mounts a full-screen wrapper in the native root host
      if (!shouldMountChildren) return null
      // a modal sheet is teleported through <Portal> to the root portal host.
      // that host is mounted by ThestralUIProvider, which may sit ABOVE the app's
      // GestureHandlerRootView - so the teleported content lands outside any
      // rngh root and every gesture inside the sheet (the drag pan, pressables
      // on the rngh press path) silently goes dead. re-establish an rngh root
      // around the teleported content so it works regardless of where the app
      // mounts GestureHandlerRootView.
      //
      // the root stays mounted and full-width whenever the sheet content is
      // (so child layout/measurement/close-animation are unaffected) and only
      // collapses to 0 height while closed so it occupies no hit area - see
      // rnghRootStyleOpen/Closed above for why pointerEvents can't be used.
      const RNGHRoot = getGestureHandlerState().RootView
      const mountedContents = <ContainerComponent>{contents}</ContainerComponent>
      const gestureContents = RNGHRoot ? (
        <RNGHRoot style={open ? rnghRootStyleOpen : rnghRootStyleClosed}>
          {mountedContents}
        </RNGHRoot>
      ) : (
        mountedContents
      )
      const modalContents = (
        <Portal
          stackZIndex={zIndex}
          hidden={!isVisuallyActive}
          accessibilityElementsHidden={hideFromReader || undefined}
          accessibilityViewIsModal={!hideFromReader}
          onRequestClose={() => requestDismiss()}
          {...portalProps}
        >
          {isWeb ? (
            <FocusScope
              loop
              focusOnIdle={false}
              enabled={open && !shouldHideParentSheet && !adapted?.disableFocusScope}
              trapped={open && !shouldHideParentSheet && adapted?.trapFocus !== false}
              onMountAutoFocus={adapted?.onOpenAutoFocus}
              onUnmountAutoFocus={
                adapted?.onCloseAutoFocus === false
                  ? (event) => event.cancel()
                  : adapted?.onCloseAutoFocus
              }
              forceUnmount={!open}
            >
              {gestureContents}
            </FocusScope>
          ) : (
            gestureContents
          )}
        </Portal>
      )

      if (isWeb) {
        return modalContents
      }

      // on native we don't support multiple modals yet... fix for now is to hide outer one
      return (
        <SheetInsideSheetContext.Provider value={onInnerSheet}>
          {modalContents}
        </SheetInsideSheetContext.Provider>
      )
    }

    return isWeb && !shouldMountChildren ? null : contents
  }
)

// Web never selects a native presentation. Avoid mounting an extra forwarding
// component or retaining the native registry in every Dialog and Sheet.
export const SheetImplementationCustom =
  process.env.THESTRALUI_TARGET === 'web'
    ? SameStyleSheet
    : createRefComponent<View, SheetProps>(
        function SheetImplementationCustom(props, forwardedRef) {
          const { platform } = getNativeCapabilities()
          const native =
            platform !== 'web' &&
            (props.native === true || (!!props.native && props.native.includes(platform)))
          if (
            !guardDrawnControl('Sheet', 'custom sheet', native ? 'native' : 'same-style')
          )
            return null
          return <SameStyleSheet {...props} ref={forwardedRef} />
        }
      )

type SheetPartStaticConfig = {
  [SHEET_OVERLAY_MARKER]?: boolean
  parentStaticConfig?: SheetPartStaticConfig
}

export function isSheetOverlayComponent(type: unknown) {
  let staticConfig = (type as { staticConfig?: SheetPartStaticConfig } | null)
    ?.staticConfig

  while (staticConfig) {
    if (staticConfig[SHEET_OVERLAY_MARKER]) {
      return true
    }
    staticConfig = staticConfig.parentStaticConfig
  }

  return false
}

function partitionSheetChildren(children: React.ReactNode) {
  const overlayChildren: React.ReactNode[] = []
  const animatedChildren: React.ReactNode[] = []

  React.Children.forEach(children, (child) => {
    const target =
      React.isValidElement(child) && isSheetOverlayComponent(child.type)
        ? overlayChildren
        : animatedChildren
    target.push(child)
  })

  return [overlayChildren, animatedChildren] as const
}

// The production resolver always returns a number. Diagnostic callbacks
// run only after a development render commits.
type SnapPosition = ReturnType<typeof resolveSnapPoint>
const useSnapPositions =
  process.env.NODE_ENV === 'production'
    ? (resolved: SnapPosition[]) => resolved as number[]
    : function useCheckedPositions(resolved: SnapPosition[]) {
        React.useEffect(() => {
          for (const point of resolved) if (typeof point === 'function') point()
        }, [resolved])
        return React.useMemo(
          () => resolved.map((point) => (typeof point === 'number' ? point : 0)),
          [resolved]
        )
      }

function resolveSnapPoint(
  mode: SnapPointsMode,
  point: string | number,
  screenSize?: number,
  frameSize?: number
) {
  if (!screenSize || !frameSize) {
    return 0
  }

  const mixed = mode === 'mixed'
  if ((mixed || mode === 'constant') && typeof point === 'number') {
    return screenSize - Math.min(screenSize, Math.max(0, point))
  }
  if (mode === 'fit' || (mixed && point === 'fit')) {
    return point === 0 ? screenSize : screenSize - Math.min(screenSize, frameSize)
  }

  const percentString = typeof point === 'string' && point.endsWith('%')
  const position = mixed
    ? percentString
      ? getPercentPosition(point.slice(0, -1), screenSize)
      : null
    : getPercentPosition(point, screenSize)
  if (position !== null) return position
  if (process.env.NODE_ENV === 'production') return 0

  return () =>
    console.warn(
      formatDiagnostic(
        'THESTRALUI_SHEET_SNAP_POINT',
        'Sheet',
        !mixed
          ? 'snapPoints contains a value that cannot be converted to a percentage'
          : percentString
            ? 'snapPoints contains an invalid percentage string'
            : 'snapPoints contains an unsupported mixed-mode value',
        mixed
          ? 'Use "fit", a pixel number, or a percentage such as "50%"'
          : 'Use a numeric percentage such as 50',
        'snapPoint',
        point
      )
    )
}

function getPercentPosition(point: string | number, screenSize: number) {
  const percent = Math.min(100, Math.max(0, Number(point))) / 100
  const offset = screenSize - percent * screenSize
  return Number.isNaN(percent) ? null : isWeb ? Math.round(offset) : offset
}
