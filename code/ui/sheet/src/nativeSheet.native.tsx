import { createRefComponent } from '@thestralui/core'
import type { ViewInstance as View } from '@thestralui/react-native-types'
import { useMemo, useRef, useState } from 'react'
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
  useSheetContext,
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
      // a native request cannot replace a controlled parent's accepted value.
      const state = useSheetOpenState(props, 'prop-wins')
      const { maxContentSize, ...sheetState } = useSheetState(props, state)
      const { open, setOpen } = state
      const openRef = useRef(open)
      openRef.current = open
      const [handles, registerGrabber] = useState(0)
      const [dismissed, setDismissed] = useState(!open)
      const [previousOpen, setPreviousOpen] = useState(open)
      if (previousOpen !== open) {
        setPreviousOpen(open)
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
      const {
        defaultOpen,
        defaultPosition,
        unmountChildrenWhenHidden,
        children,
        ...rendererProps
      } = props
      return (
        <SheetNativeSystemContext.Provider value>
          <NativeGrabberContext.Provider value={registerGrabber}>
            <SheetProvider {...sheetState} onlyShowContainer>
              <Renderer
                {...rendererProps}
                showsGrabber={props.showsGrabber ?? (handles > 0 ? true : undefined)}
                ref={ref}
                unmountChildrenWhenHidden={unmountChildrenWhenHidden}
                open={open}
                onOpenChange={setOpen}
                position={position}
                onPositionChange={sheetState.setPosition}
                snapPoints={points}
                onDismiss={() => {
                  if (openRef.current) return
                  setDismissed(true)
                  state.onNativeDismiss?.()
                }}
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
  scope,
  dismissOnSnapToBottom,
  disableDrag,
  dismissOnOverlayPress,
  ...props
}: NativeSheetRendererProps) {
  const { frameSize } = useSheetContext(scope)
  return (
    <SystemPresentation
      {...props}
      kind="sheet"
      dismissible={dismissOnSnapToBottom ?? !disableDrag}
      disableDrag={disableDrag}
      dismissOnOverlayPress={dismissOnOverlayPress}
      fitHeight={frameSize}
    />
  )
}
