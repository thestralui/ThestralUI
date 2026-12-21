import { getVariableValue, useComposedRefs, useTheme, View } from '@thestralui/core'
import {
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { DeviceInfo, Dimensions, UIManager, useWindowDimensions } from 'react-native'
import { SafeAreaFrameContext } from 'react-native-safe-area-context'
import type { FormSheetProps } from 'react-native-screens/experimental'
import { MaterialSheetViewportContext } from './SheetContext'
import type { NativeSheetRenderer, NativeSheetRendererProps, SheetProps } from './types'
import { useSafeAreaInsets } from './useSafeAreaInsets'

// A standalone Material FormSheet measures its React content for a fit detent,
// then places its native drag handle inside that same height. Reserve the
// standard Material minimum touch target once so the last row is visible.
const materialSheetMetrics = { dragHandleHeight: 48, minimumTouchTarget: 48 } as const

const hasKeyboardViewport = Boolean(
  (globalThis as any).expo?.modules?.ThestralMaterial?.sheetKeyboardBoundsAvailable
)
let SheetFrame = View
if ((globalThis as any).expo?.modules?.ThestralMaterial?.sheetFrameAvailable) {
  try {
    SheetFrame = require('expo-modules-core').requireNativeViewManager(
      'ThestralMaterial',
      'MaterialSheetFrame'
    )
  } catch {
    // Standalone hosts can still present with the regular React frame.
  }
}
let BackdropAnchor:
  | React.ComponentType<{
      fitToContents: boolean
      startExpanded?: boolean
      didAppear: boolean
      paneTitle?: string
      avoidKeyboard?: boolean
      onKeyboardViewport?: (event: { nativeEvent: { height: number } }) => void
      onPeekInset: (event: {
        nativeEvent: { inset: number; dialogHeight?: number }
      }) => void
      style: { position: 'absolute'; width: number; height: number }
    }>
  | undefined
if ((globalThis as any).expo?.modules?.ThestralMaterial?.sheetBackdropBoundsAvailable) {
  try {
    BackdropAnchor = require('expo-modules-core').requireNativeViewManager(
      'ThestralMaterial',
      'MaterialSheetBackdropAnchor'
    )
  } catch {
    // A standalone form sheet can measure its bounds without the optional anchor.
  }
}

// Only an installed native anchor can name the pane. Older binaries and
// standalone hosts still expose the author's label on the content view.
const hasPaneTitle = Boolean(
  BackdropAnchor &&
  (globalThis as any).expo?.modules?.ThestralMaterial?.sheetPaneTitleAvailable
)

export function hasMaterialSheetPaneTitle() {
  return hasPaneTitle
}

export function supportsMaterialSheet(props: SheetProps) {
  // Material supports fit or up to three discrete fractions. Preserve the custom
  // sheet's exact behavior for combinations the native window doesn't implement.
  const points = props.snapPoints ?? [80]
  return (
    !props.disableDrag &&
    props.dismissOnOverlayPress !== false &&
    props.position === undefined &&
    points.length <= 3 &&
    (points.length === 1 || !points.includes('fit'))
  )
}

export function getMaterialSheet(): NativeSheetRenderer | undefined {
  try {
    if (!UIManager?.hasViewManagerConfig?.('RNSFormSheetHost')) return
    const { FormSheet } = require('react-native-screens/experimental') as {
      FormSheet?: React.ComponentType<FormSheetProps>
    }
    if (FormSheet) return (props) => <MaterialSheet {...props} Host={FormSheet} />
  } catch {
    // The standalone Material host is an optional peer.
  }
}

export function MaterialSheet({
  Host,
  open,
  onOpenChange,
  snapPoints,
  position,
  onPositionChange,
  onDismiss,
  moveOnKeyboardChange,
  unmountChildrenWhenHidden,
  children,
  ref,
  'aria-label': label,
}: NativeSheetRendererProps & { Host: React.ComponentType<FormSheetProps> }) {
  const { height, width, scale, fontScale } = useWindowDimensions()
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
  const theme = useTheme()
  const backgroundColor = getVariableValue(theme.surface ?? theme.background)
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
  const [peekInset, setPeekInset] = useState<number>()
  const [keyboardViewport, setKeyboardViewport] = useState(0)
  const layout = (globalThis as any).expo?.modules?.ThestralMaterial?.sheetLayout as
    | {
        maxWidth: number
        addsNavigationInset: boolean
        reportsZeroPeekInset?: boolean
        supportsInitialExpansion?: boolean
      }
    | undefined
  // Appearance releases the initial width, but can precede the first peek
  // measurement. Keep the navigation allowance until the anchor confirms it.
  // Older hosts do not send an initial zero when a detent excludes the bar.
  const estimatePeek = !didAppear || (BackdropAnchor && layout?.reportsZeroPeekInset)
  // The host has no width until Screens reports its native frame. A narrow
  // intrinsic layout here would paint a partial editor during navigation.
  const initialWidth =
    !didAppear && layout && layout.maxWidth > 0 && width > 0
      ? Math.min(width, layout.maxWidth)
      : undefined
  const openRef = useRef(open)
  const nativeDismissal = useRef<'requested' | 'exited' | null>(null)
  // A swipe to STATE_HIDDEN can deliver the request and disappearance
  // together. Reconcile the owner's next open prop before replacing a
  // window whose dismissal was refused.
  if (frameState === 'exited') {
    if (open || unmountChildrenWhenHidden) {
      setFrameState(open ? 'initial' : 'dismissed')
      setGeneration((current) => current + 1)
    } else {
      setFrameState('mounted')
    }
  }
  useLayoutEffect(() => {
    const changed = openRef.current !== open
    openRef.current = open
    if (nativeDismissal.current === 'exited') {
      nativeDismissal.current = null
      if (!open) onDismiss()
    } else if (changed) {
      nativeDismissal.current = null
    }
  }, [open, generation, onDismiss])
  const detents = useMemo(() => {
    if (snapPoints[0].type === 'fit') return 'fitToContents' as const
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
            : 1
      const value = Math.min(1, Math.max(0.01, fraction))
      if (index === position || !stops.has(value)) stops.set(value, index)
    })
    const sorted = Array.from(stops, ([value, index]) => ({ value, index })).sort(
      (a, b) => a.value - b.value
    )
    // Screens converts the ratio of the upper two stops to a float.
    // Material throws if it rounds to 1, even for distinct JS numbers.
    if (sorted.length === 3 && Math.fround(sorted[1].value / sorted[2].value) === 1) {
      if (sorted[1].index === position) sorted[2].index = position
      sorted.splice(1, 1)
    }
    return sorted
  }, [snapPoints, dialogHeight, position])
  const fit = detents === 'fitToContents'
  // A fractional detent positions a window over the maximum Yoga frame. Bound
  // React content to the current detent, including the native grabber and bars,
  // so a fixed action after a flexing scroller stays inside the visible window.
  const selected = fit ? 1 : (detents.find((p) => p.index === position)?.value ?? 1)
  const collapsed = !fit && detents.length > 1 && detents[0].index === position
  const next = collapsed ? detents[1].value : 0
  // A collapsed Material 3 peek includes the navigation padding. Prefer
  // the physical reading as soon as the backdrop anchor reports it.
  const systemInset = insets?.bottom ?? 0
  const includedInset = collapsed
    ? Math.min(
        systemInset,
        peekInset ?? (estimatePeek && layout?.addsNavigationInset ? systemInset : 0)
      )
    : 0
  const excludedInset = systemInset - includedInset
  // A narrow split window can leave less than one target in the scroll
  // viewport. Scrolling alone can never reveal it. Lift only the native
  // peek, preserving the selected stop and the mounted editor on resize.
  // Each set of window metrics owns its measurements. A late layout from
  // a previous window or presentation cannot raise the new one.
  const peek = useMemo(
    () => ({
      selected,
      next,
      pixels: dialogHeight * scale,
      width,
      fontScale,
      open,
      excludedInset,
    }),
    [selected, next, dialogHeight, scale, width, fontScale, open, excludedInset]
  )
  const [adjustment, setAdjustment] = useState<{ peek: typeof peek; fraction: number }>()
  const fraction = adjustment?.peek === peek ? adjustment.fraction : selected
  const measureViewport = useCallback(
    (room: number) => {
      if (!(room >= 0 && peek.pixels > 0)) return
      const missing =
        Math.round(materialSheetMetrics.minimumTouchTarget * scale) -
        Math.round(room * scale)
      if (missing <= 0) return
      // Screens truncates the peek to pixels. Reserve one for rounding
      // and keep all authored stops strictly ordered even when very close.
      const raised = Math.min(
        peek.next - 1 / peek.pixels,
        fraction + (missing + 1) / peek.pixels
      )
      if (raised <= fraction) return
      // Several panes can report in the same commit. Keep enough room for
      // the shortest one, even if a fixed action wraps after first layout.
      setAdjustment((current) =>
        current?.peek === peek && current.fraction >= raised
          ? current
          : { peek, fraction: raised }
      )
    },
    [peek, fraction, scale]
  )
  const detentHeight = Math.max(
    0,
    Math.min(maxFitHeight, dialogHeight * fraction - excludedInset) -
      materialSheetMetrics.dragHandleHeight
  )
  // Screens hosts the editor in its own edge-to-edge dialog. Its keyboard
  // can cover the content even when the activity did not resize. The native
  // measurement starts below the grabber and ends at the keyboard edge.
  const avoidKeyboard = !fit && !!moveOnKeyboardChange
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
      prefersGrabberVisible
      nativeContainerStyle={{ backgroundColor }}
      onDidAppear={() => setDidAppear(true)}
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
        if (!fit && detents[nativeEvent.index])
          onPositionChange(detents[nativeEvent.index].index)
      }}
    >
      <SheetFrame
        ref={frameRef}
        collapsable={BackdropAnchor ? false : undefined}
        accessibilityViewIsModal
        // Screens mounts the real controls before the dialog has painted.
        // Wait for native entry to finish before offering moving targets.
        importantForAccessibility={open && !didAppear ? 'no-hide-descendants' : undefined}
        accessibilityLabel={hasPaneTitle ? undefined : label}
        style={
          fit
            ? {
                width: initialWidth,
                paddingBottom: materialSheetMetrics.dragHandleHeight,
                maxHeight: maxFitHeight,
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
        {BackdropAnchor && (
          <BackdropAnchor
            fitToContents={fit}
            {...(layout?.supportsInitialExpansion && {
              startExpanded: !fit && detents.length === 1 && detents[0].value === 1,
            })}
            {...(hasPaneTitle && { paneTitle: label })}
            didAppear={didAppear && open}
            onPeekInset={({ nativeEvent }) => {
              setPeekInset(nativeEvent.inset)
              const height = nativeEvent.dialogHeight
              if (
                open &&
                collapsed &&
                height &&
                height > 0 &&
                height !== measuredHeight
              ) {
                setPeekWindow({ visit, height })
              }
            }}
            {...(hasKeyboardViewport && {
              avoidKeyboard,
              onKeyboardViewport: ({ nativeEvent }) =>
                setKeyboardViewport(nativeEvent.height),
            })}
            style={{ position: 'absolute', width: 0, height: 0 }}
          />
        )}
        <MaterialSheetViewportContext.Provider
          value={
            open && collapsed && !(avoidKeyboard && keyboardViewport > 0)
              ? measureViewport
              : null
          }
        >
          {children}
        </MaterialSheetViewportContext.Provider>
      </SheetFrame>
    </Host>
  )
}
