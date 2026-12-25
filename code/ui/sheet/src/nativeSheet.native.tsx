import { useNativeControlLabel } from '@thestralui/web/internal-runtime'
import {
  createChangeEventDetails,
  createRefComponent,
  useThemeScheme,
} from '@thestralui/core'
import type { ViewInstance as View } from '@thestralui/react-native-types'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { getMaterialSheet } from './materialSheet.native'
import {
  getNativeCapabilities,
  nativeControlFailure,
  resolveControl,
} from '@thestralui/constants'
import {
  NativeGrabberContext,
  SheetNativeSystemContext,
  SheetProvider,
} from './SheetContext'
import type {
  NativeSheetRenderer,
  NativeSheetRendererProps,
  NativeSheetSnapPoint,
  SheetNativePlatforms,
  SheetProps,
} from './types'
import { hasSystemPresentation, SystemPresentation } from './system-presentation'
import { useSheetOpenState } from './useSheetOpenState'
import { useSheetState } from './useSheetState'

const nativeSheets: Partial<Record<SheetNativePlatforms, NativeSheetImplementation>> = {}
type NativeSheetImplementation = ReturnType<typeof createRefComponent<View, SheetProps>>

let installedMaterialSheet: NativeSheetImplementation | undefined

export function getNativeSheet(platform: SheetNativePlatforms, _props?: SheetProps) {
  if (getNativeCapabilities().platform !== platform) return null
  const entry = resolveControl('Sheet')
  if (entry.kind !== 'native') return null
  if (!nativeSheets[platform]) {
    if (platform === 'ios') {
      if (!hasSystemPresentation()) {
        nativeControlFailure(
          'Sheet',
          'Missing native module ' + entry.module + '. Link it and rebuild the app.'
        )
        return null
      }
      setupNativeSheet('ios', IOSSheet)
    } else {
      const renderer = getMaterialSheet(true)
      if (renderer) {
        setupNativeSheet('android', renderer)
        installedMaterialSheet = nativeSheets.android
      }
    }
  }
  // The loader that knows which registration failed owns the diagnostic.
  return nativeSheets[platform] ?? null
}

/** Whether the native sheet publishes its label as an Android pane title.
 * Callers can omit their own title announcement when Android owns it. */
export function hasNativeSheetPaneTitle(_props?: SheetProps): boolean {
  if (getNativeCapabilities().platform !== 'android') return false
  if (!nativeSheets.android) {
    const renderer = getMaterialSheet()
    if (renderer) {
      setupNativeSheet('android', renderer)
      installedMaterialSheet = nativeSheets.android
    }
  }
  const renderer = nativeSheets.android
  return !!renderer && renderer === installedMaterialSheet
}

export function setupNativeSheet(
  platform: SheetNativePlatforms,
  Renderer: NativeSheetRenderer
) {
  nativeSheets[platform] = createRefComponent<View, SheetProps>(
    function NativeSheet(props, ref) {
      useEffect(() => {
        if (
          process.env.NODE_ENV !== 'production' &&
          (!props.modal || props.disableRemoveScroll)
        )
          console.warn(
            '[ThestralUI] Native Sheet is always modal. Use a drawn Sheet for inline presentation or disableRemoveScroll.'
          )
      }, [props.modal, props.disableRemoveScroll])
      // a native request cannot replace a controlled parent's accepted value.
      const labelledBy = props['aria-labelledby']
      const referenced = useNativeControlLabel(
        labelledBy ? 'aria-labelledby:' + labelledBy : undefined
      )
      const state = useSheetOpenState(props, 'prop-wins')
      const { maxContentSize, ...sheetState } = useSheetState(props, state)
      const { open, setOpen, onNativeDismiss } = state
      const openRef = useRef(open)
      openRef.current = open
      const [handles, registerGrabber] = useState(0)
      const [dismissed, setDismissed] = useState(!open)
      // Adapt signals the handoff for one render. Keep that decision with
      // this opening while UIKit waits for fit or Screens mounts its frame.
      const skipNextAnimation = open && !!state.controller?.skipNextAnimation
      const [entry, setEntry] = useState({ open, skipNextAnimation })
      if (entry.open !== open) {
        setEntry({ open, skipNextAnimation })
        if (open) setDismissed(false)
      }
      const { snapPoints, snapPointsMode } = sheetState
      const points = useMemo(() => {
        const authored = props.dismissOnSnapToBottom
          ? snapPoints.slice(0, -1)
          : snapPoints
        const valid: NativeSheetSnapPoint[] = []
        for (const point of authored) {
          if (
            point === 'fit' &&
            (snapPointsMode === 'fit' || snapPointsMode === 'mixed')
          ) {
            valid.push({ type: 'fit' })
            continue
          }
          if (snapPointsMode === 'fit') continue
          const percent =
            snapPointsMode === 'percent' ||
            (snapPointsMode === 'mixed' &&
              typeof point === 'string' &&
              point.endsWith('%'))
          const value =
            typeof point === 'string'
              ? Number(percent ? point.replace(/%$/, '') : point)
              : point
          if (Number.isFinite(value) && value > 0)
            valid.push({
              type: percent ? 'percent' : 'height',
              value: percent ? Math.min(100, value) : value,
            })
        }
        if (valid.length !== authored.length && process.env.NODE_ENV !== 'production')
          console.warn('Sheet ignored invalid native snap points.')
        if (!valid.length)
          valid.push(
            snapPointsMode === 'fit' ? { type: 'fit' } : { type: 'percent', value: 80 }
          )
        return valid
      }, [snapPoints, snapPointsMode, props.dismissOnSnapToBottom])
      const index = sheetState.position
      const position = !open
        ? -1
        : index < 0 ||
            !Number.isFinite(index) ||
            (props.dismissOnSnapToBottom && index === points.length)
          ? 0
          : Math.min(points.length - 1, Math.trunc(index))
      // Keep Fabric and the content mounted for measurement. Presenting a fit
      // detent with the initial zero makes UIKit start at its one-point minimum
      // and resize during presentation. A measured zero is still a valid size.
      const { contentRef, setFrameSize } = sheetState
      const [measured, setMeasured] = useState<false | 'container' | 'body'>(false)
      const measureFrame = useCallback<typeof setFrameSize>(
        (height) => {
          setFrameSize(height)
          setMeasured('container')
        },
        [setFrameSize]
      )
      const waitingForFit =
        Renderer === IOSSheet && open && points[position]?.type === 'fit' && !measured
      const wasWaitingForFit = useRef(false)
      const finishDismissal = useCallback(() => {
        if (openRef.current) return
        setDismissed(true)
        if (props.unmountChildrenWhenHidden) setMeasured(false)
        onNativeDismiss?.()
      }, [onNativeDismiss, props.unmountChildrenWhenHidden])
      useLayoutEffect(() => {
        // UIKit cannot report a dismissal if presentation was canceled before layout.
        const canceled = wasWaitingForFit.current && !open
        wasWaitingForFit.current = waitingForFit
        if (canceled) finishDismissal()
        // A sheet without a Container has no layout event to wait for.
        if (waitingForFit && !contentRef.current) setMeasured('body')
      }, [waitingForFit, open, finishDismissal, contentRef])
      const {
        defaultOpen,
        defaultPosition,
        unmountChildrenWhenHidden,
        children,
        ...rendererProps
      } = props
      return (
        <SheetNativeSystemContext.Provider value={entry}>
          <NativeGrabberContext.Provider value={registerGrabber}>
            <SheetProvider
              {...sheetState}
              setFrameSize={Renderer === IOSSheet ? measureFrame : setFrameSize}
              onlyShowContainer
            >
              <Renderer
                {...rendererProps}
                {...(Renderer === IOSSheet &&
                  measured === 'container' && { fitHeight: sheetState.frameSize })}
                aria-label={props['aria-label'] ?? referenced}
                showsGrabber={props.showsGrabber ?? (handles > 0 ? true : undefined)}
                ref={ref}
                unmountChildrenWhenHidden={unmountChildrenWhenHidden}
                open={open && !waitingForFit}
                onOpenChange={(open) =>
                  setOpen(
                    open,
                    createChangeEventDetails(open ? 'native-change' : 'native-dismiss')
                  )
                }
                position={position}
                onPositionChange={sheetState.setPosition}
                snapPoints={points}
                onDismiss={finishDismissal}
              >
                {unmountChildrenWhenHidden && dismissed ? null : children}
              </Renderer>
            </SheetProvider>
          </NativeGrabberContext.Provider>
        </SheetNativeSystemContext.Provider>
      )
    }
  )
}

function IOSSheet({
  scope: _scope,
  dismissOnSnapToBottom,
  disableDrag,
  dismissOnOverlayPress,
  ...props
}: NativeSheetRendererProps & { fitHeight?: number }) {
  return (
    <SystemPresentation
      {...props}
      kind="sheet"
      label={props['aria-label']}
      appearance={useThemeScheme()}
      dismissible={dismissOnSnapToBottom ?? !disableDrag}
      disableDrag={disableDrag}
      dismissOnOverlayPress={dismissOnOverlayPress}
    />
  )
}
