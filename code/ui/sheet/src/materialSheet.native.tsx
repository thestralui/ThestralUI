import { controlHost, nativeControlView } from '@thestralui/native'
import { PortalProvider } from '@thestralui/portal'
import {
  View,
  getNativeCapabilities,
  resolveControl,
  nativeControlFailure,
  useComposedRefs,
  useEvent,
} from '@thestralui/core'
import {
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { DeviceInfo, Dimensions, UIManager, useWindowDimensions } from 'react-native'
import type { FormSheetProps } from 'react-native-screens/experimental'
import type { NativeSheetRenderer, NativeSheetRendererProps } from './types'
import { MATERIAL_TOUCH_TARGET } from './constants'
import { SheetNativeSystemContext } from './SheetContext'
import { SafeAreaFrameContext, useSafeAreaInsets } from './useSafeAreaInsets.native'

// A standalone Material FormSheet measures its React content for a fit detent,
// then places its native drag handle inside that same height. Reserve the
// standard Material minimum touch target once so the last row is visible.
export function getMaterialSheet(required = false): NativeSheetRenderer | undefined {
  const entry = resolveControl('Sheet')
  if (entry.kind !== 'native' || getNativeCapabilities().platform !== 'android') return
  function missing() {
    if (required)
      nativeControlFailure(
        'Sheet',
        'Missing native host ' +
          registration +
          '. Link the native module and rebuild the app.'
      )
  }
  const registration = entry.module + '.' + entry.view
  if (!entry.view || !UIManager?.hasViewManagerConfig?.(entry.view)) {
    missing()
    return
  }
  if (!controlHost('SheetFrame') || !controlHost('SheetBackdrop')) return
  try {
    const { FormSheet } = require('react-native-screens/experimental') as {
      FormSheet?: React.ComponentType<FormSheetProps>
    }
    if (FormSheet) return (props) => <MaterialSheet {...props} Host={FormSheet} />
  } catch (error) {
    nativeControlFailure(
      'Sheet',
      'Unable to load react-native-screens FormSheet: ' + String(error)
    )
    return
  }
  missing()
}

const BackdropAnchor = nativeControlView('SheetBackdrop')
const SheetFrame = nativeControlView('SheetFrame')
export function MaterialSheet({
  Host,
  open,
  onOpenChange,
  snapPoints,
  position,
  onPositionChange,
  onDismiss,
  moveOnKeyboardChange,
  modal,
  disableRemoveScroll,
  disableDrag,
  dismissOnOverlayPress,
  dismissOnSnapToBottom,
  showsGrabber = !disableDrag,
  unmountChildrenWhenHidden,
  children,
  ref,
  'aria-label': label,
}: NativeSheetRendererProps & {
  Host: React.ComponentType<FormSheetProps & { skipNextAnimation?: boolean }>
}) {
  const allowBackgroundInteraction = !modal || !!disableRemoveScroll
  const portalId = useId()
  const entry = useContext(SheetNativeSystemContext)
  const { height, width, scale } = useWindowDimensions()
  const dragHandleHeight = showsGrabber ? MATERIAL_TOUCH_TARGET : 0
  const frame = useContext(SafeAreaFrameContext)
  const insets = useSafeAreaInsets()
  // Screens measures every stop against the dialog decor, which can occupy
  // only part of a display in split screen. Legacy windows exclude the bars.
  const bars = (insets?.top ?? 0) + (insets?.bottom ?? 0)
  const screenHeight = Dimensions.get('screen').height
  let dialogHeight = height
  if (height < screenHeight && bars > 0) {
    if (!DeviceInfo.getConstants().isEdgeToEdge) {
      dialogHeight = Math.min(screenHeight, height + bars)
    } else if (
      frame &&
      frame.x === 0 &&
      frame.y === 0 &&
      Math.abs(frame.width - width) * scale <= 1 &&
      frame.height > height &&
      [insets?.top, insets?.bottom, bars].some(
        (inset) => inset && Math.abs(frame.height - height - inset) * scale <= 1
      )
    ) {
      // Before the Activity is attached, RN can report app bounds without
      // a system bar even for edge-to-edge windows. Only restore a measured
      // bar difference, never a stale full-screen frame during a resize.
      dialogHeight = frame.height
    }
  }
  // The activity can miss a split-screen resize while the open dialog
  // already uses its new decor height. Screens derives its stops from that
  // decor. Keep the measurement local to the current presentation and stop.
  const visit = useMemo(() => ({ open, position }), [open, position])
  const [peekWindow, setPeekWindow] = useState<{ visit: typeof visit; height: number }>()
  const measuredHeight = peekWindow?.visit === visit ? peekWindow.height : undefined
  if (measuredHeight) dialogHeight = measuredHeight
  const maxFitHeight = Math.max(0, dialogHeight - bars)
  const [generation, setGeneration] = useState(0)
  // Screens opens the dialog while applying host props, before Fabric inserts
  // the host's children. Commit the editor and its measurement anchor first
  // when navigating directly into an open sheet or remounting its editor.
  const [frameState, setFrameState] = useState<
    'initial' | 'mounted' | 'dismissed' | 'exited'
  >(!open && unmountChildrenWhenHidden ? 'dismissed' : 'initial')
  const onContentRef = useCallback((node: unknown) => {
    if (node) setFrameState('mounted')
  }, [])
  const contentRef = useComposedRefs(ref, onContentRef)
  // Preserve the measurable native ref when Expo wraps the content frame.
  const frameRef = useCallback(
    (node: Parameters<typeof contentRef>[0]) => {
      const host = node as { getNativeRef?(): typeof node } | null
      contentRef(host?.getNativeRef?.() ?? node)
    },
    [contentRef]
  )
  const [didAppear, setDidAppear] = useState(false)
  const [appearedEntry, setAppearedEntry] = useState<typeof entry>(null)
  const [peekInset, setPeekInset] = useState<number>()
  const [keyboardViewport, setKeyboardViewport] = useState(0)
  const layout = getNativeCapabilities().modules.ThestralMaterial?.sheetLayout as
    | {
        maxWidth: number
        addsNavigationInset: boolean
      }
    | undefined
  // Appearance releases the initial width, but can precede the first peek
  // measurement. Keep the navigation allowance until the anchor confirms it.
  // The host has no width until Screens reports its native frame. A narrow
  // intrinsic layout here would paint a partial editor during navigation.
  const initialWidth =
    !didAppear && layout && layout.maxWidth > 0 && width > 0
      ? Math.min(width, layout.maxWidth)
      : undefined
  const openRef = useRef(open)
  const notifyDismiss = useEvent(onDismiss)
  const nativeDismissal = useRef<'requested' | 'exited' | null>(null)
  // When the request and disappearance arrive in one batch, the committed
  // owner prop determines whether this visit ended or must be re-presented.
  if (frameState === 'exited' && !open) {
    setFrameState(unmountChildrenWhenHidden ? 'dismissed' : 'mounted')
    if (unmountChildrenWhenHidden) setGeneration((current) => current + 1)
  }
  // Screens changes its internal target to closed on native dismissal.
  // Commit isOpen=false before reasserting a refused request. Replacing the
  // host would also replace the live editor and discard its draft.
  useLayoutEffect(() => {
    const changed = openRef.current !== open
    openRef.current = open
    if (nativeDismissal.current === 'exited') {
      if (open) {
        // Fabric can combine consecutive JS commits before applying the
        // view props. Leave a complete frame for Screens to observe closed
        // before issuing the distinct reopen that shows its dialog again.
        let frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => {
            nativeDismissal.current = null
            setFrameState('mounted')
          })
        })
        return () => cancelAnimationFrame(frame)
      }
      nativeDismissal.current = null
      notifyDismiss()
    } else if (changed) {
      nativeDismissal.current = null
    }
  }, [open, frameState, notifyDismiss])
  const mixedFit =
    snapPoints.length > 1 && snapPoints.some((point) => point.type === 'fit')
  const [naturalHeight, setNaturalHeight] = useState<number>()
  const [snapRevision, acknowledgeSnap] = useState(0)
  const { detents, extendedStops } = useMemo(() => {
    if (snapPoints.length === 1 && snapPoints[0].type === 'fit')
      return { detents: 'fitToContents' as const, extendedStops: undefined }
    // Rotation can put several fixed heights above the new window. Screens
    // rejects the entire list if any fractions coincide. Keep the selected
    // authored index for a shared stop until the heights separate again.
    const stops = new Map<number, number>()
    snapPoints.forEach((point, index) => {
      const fraction =
        point.type === 'percent'
          ? point.value / 100
          : point.type === 'height'
            ? point.value / Math.max(1, dialogHeight)
            : naturalHeight === undefined
              ? 1
              : (naturalHeight + dragHandleHeight) / Math.max(1, dialogHeight)
      const value = Math.min(1, Math.max(0.01, fraction))
      if (index === position || !stops.has(value)) stops.set(value, index)
    })
    const sorted = Array.from(stops, ([value, index]) => ({ value, index })).sort(
      (a, b) => a.value - b.value
    )
    // Stops that coincide at Material's float precision share an index.
    // A half-expanded ratio rounded to one would otherwise be rejected.
    for (let index = sorted.length - 2; index >= 0; index--) {
      if (Math.fround(sorted[index].value / sorted[index + 1].value) === 1) {
        if (sorted[index].index === position) sorted[index + 1].index = position
        sorted.splice(index, 1)
      }
    }
    if (sorted.length <= 3) return { detents: sorted, extendedStops: undefined }

    // Screens owns the window and its end stops. The Material anchor receives
    // every fraction and moves the half-expanded stop after each drag.
    const selected = sorted.findIndex((item) => item.index === position)
    const middle =
      selected > 0 && selected < sorted.length - 1
        ? selected
        : Math.floor(sorted.length / 2)
    return {
      detents: [sorted[0], sorted[middle], sorted[sorted.length - 1]],
      extendedStops: {
        sorted,
        fractions: sorted.map((item) => item.value),
        index: Math.max(0, selected),
      },
    }
  }, [snapPoints, dialogHeight, position, naturalHeight, dragHandleHeight])
  const fit = detents === 'fitToContents'
  // A fractional detent positions a window over the maximum Yoga frame. Bound
  // React content to the current detent, including the native grabber and bars,
  // so a fixed action after a flexing scroller stays inside the visible window.
  const selected = fit ? 1 : (detents.find((p) => p.index === position)?.value ?? 1)
  const collapsed = !fit && detents.length > 1 && detents[0].index === position
  // A collapsed Material 3 peek includes the navigation padding. Prefer
  // the physical reading as soon as the backdrop anchor reports it.
  const systemInset = insets?.bottom ?? 0
  const includedInset = collapsed
    ? Math.min(systemInset, peekInset ?? (layout?.addsNavigationInset ? systemInset : 0))
    : 0
  const excludedInset = systemInset - includedInset
  // The content scrolls inside the authored detent, including in split view.
  const fraction = selected
  const detentHeight = Math.max(
    0,
    Math.min(maxFitHeight, dialogHeight * fraction - excludedInset) - dragHandleHeight
  )
  // Screens hosts the editor in its own dialog. Its keyboard
  // can cover the content even when the activity did not resize. The native
  // measurement starts below the grabber and ends at the keyboard edge.
  const avoidKeyboard = !!moveOnKeyboardChange
  const visibleContentHeight =
    avoidKeyboard && keyboardViewport > 0
      ? Math.min(detentHeight, keyboardViewport)
      : detentHeight
  // A dismissed, unmounted editor has no live frame to measure. Keeping
  // its old dialog makes Screens wait for a Fabric layout that can have
  // exactly the previous dimensions. Let the new editor mount first.
  if (!open && frameState === 'dismissed') return null
  return (
    <Host
      key={generation}
      isOpen={open && frameState === 'mounted'}
      skipNextAnimation={
        open &&
        frameState === 'mounted' &&
        !!entry?.skipNextAnimation &&
        appearedEntry !== entry
      }
      detents={
        fit ? detents : detents.map((p) => (p.index === position ? fraction : p.value))
      }
      initialDetentIndex={
        fit
          ? 0
          : Math.max(
              0,
              detents.findIndex((p) => p.index === position)
            )
      }
      prefersGrabberVisible={showsGrabber}
      onDidAppear={() => {
        // A refused swipe presents again for the same logical open.
        setAppearedEntry(entry)
        setDidAppear(true)
      }}
      onNativeDismiss={() => {
        if (!openRef.current || nativeDismissal.current) return
        nativeDismissal.current = 'requested'
        onOpenChange(false)
      }}
      onDidDisappear={() => {
        setDidAppear(false)
        setPeekInset(undefined)
        setPeekWindow(undefined)
        setKeyboardViewport(0)
        // Screens reopens a dialog itself when isOpen changed during exit.
        if (!openRef.current) {
          // A synchronous reopen from onDismiss still needs a fresh editor ref.
          if (unmountChildrenWhenHidden) {
            setFrameState('dismissed')
            setGeneration((current) => current + 1)
          }
          onDismiss()
        } else if (nativeDismissal.current === 'requested') {
          nativeDismissal.current = 'exited'
          setFrameState('exited')
        }
      }}
      onDetentChanged={({ nativeEvent }) => {
        if (!fit && !extendedStops && detents[nativeEvent.index])
          onPositionChange(detents[nativeEvent.index].index)
      }}
    >
      <SheetFrame
        ref={frameRef}
        collapsable={false}
        accessibilityViewIsModal={!allowBackgroundInteraction}
        style={
          fit
            ? {
                width: initialWidth,
                paddingBottom: dragHandleHeight,
                maxHeight:
                  avoidKeyboard && keyboardViewport > 0
                    ? Math.min(maxFitHeight, keyboardViewport + dragHandleHeight)
                    : maxFitHeight,
              }
            : // With no measured parent, a flex child gets zero height. Start at
              // the actual peek, then follow the host as the user drags it.
              initialWidth
              ? {
                  width: initialWidth,
                  height: visibleContentHeight,
                  maxHeight: visibleContentHeight,
                }
              : { flex: 1, maxHeight: visibleContentHeight }
        }
      >
        <BackdropAnchor
          snapFractions={extendedStops?.fractions}
          selectedDetent={extendedStops?.index}
          snapRevision={snapRevision}
          onSnap={({ nativeEvent }: { nativeEvent: { index: number } }) => {
            const next = extendedStops?.sorted[nativeEvent.index]
            if (!next) return
            onPositionChange(next.index)
            // A controlled owner may refuse the change. Reconcile even then.
            acknowledgeSnap((value) => value + 1)
          }}
          allowBackgroundInteraction={allowBackgroundInteraction}
          fitToContents={fit}
          disableDrag={!!disableDrag}
          cancelable={dismissOnOverlayPress !== false || dismissOnSnapToBottom !== false}
          dismissOnTouchOutside={
            !allowBackgroundInteraction && dismissOnOverlayPress !== false
          }
          hideable={dismissOnSnapToBottom !== false}
          // Give Material the intended initial state before it measures its
          // first frame. Starting at peek can settle toward an obsolete top.
          startExpanded={!fit && detents[detents.length - 1]?.index === position}
          paneTitle={label}
          didAppear={didAppear && open}
          onPeekInset={({
            nativeEvent,
          }: {
            nativeEvent: { inset: number; dialogHeight?: number }
          }) => {
            setPeekInset(nativeEvent.inset)
            const height = nativeEvent.dialogHeight
            if (open && collapsed && height && height > 0 && height !== measuredHeight) {
              setPeekWindow({ visit, height })
            }
          }}
          avoidKeyboard={avoidKeyboard}
          onKeyboardViewport={({ nativeEvent }: { nativeEvent: { height: number } }) =>
            setKeyboardViewport(nativeEvent.height)
          }
          style={{ position: 'absolute', width: 0, height: 0 }}
        />
        <PortalProvider rootHostName={`sheet-${portalId}`}>
          {mixedFit ? (
            <View
              flexShrink={0}
              onLayout={(event) => setNaturalHeight(event.nativeEvent.layout.height)}
            >
              {children}
            </View>
          ) : (
            children
          )}
        </PortalProvider>
      </SheetFrame>
    </Host>
  )
}
