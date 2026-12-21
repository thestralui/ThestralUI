import { createRefComponent } from '@thestralui/core'
import type { ViewInstance as View } from '@thestralui/react-native-types'
import { useMemo, useRef, useState } from 'react'
import {
  getMaterialSheet,
  hasMaterialSheetPaneTitle,
  supportsMaterialSheet,
} from './materialSheet.native'
import { Platform } from 'react-native'
import { SheetNativeSystemContext, SheetProvider, useSheetContext } from './SheetContext'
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

export function getNativeSheet(platform: SheetNativePlatforms, props?: SheetProps) {
  if (Platform.OS !== platform) return null
  if (platform === 'ios' && !nativeSheets.ios && hasSystemPresentation()) {
    setupNativeSheet('ios', IOSSheet)
  }
  if (platform === 'android') {
    if (!nativeSheets.android) {
      const renderer = getMaterialSheet()
      if (renderer) {
        setupNativeSheet('android', renderer)
        installedMaterialSheet = nativeSheets.android
      }
    }
    if (
      nativeSheets.android === installedMaterialSheet &&
      props &&
      !supportsMaterialSheet(props)
    ) {
      return null
    }
  }
  return nativeSheets[platform] ?? null
}

/** Whether the native sheet publishes its label as an Android pane title.
 * Callers can omit their own title announcement when Android owns it. */
export function hasNativeSheetPaneTitle(props?: SheetProps): boolean {
  const renderer = getNativeSheet('android', props)
  return !!renderer && renderer === installedMaterialSheet && hasMaterialSheetPaneTitle()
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
        return authored.map((point): NativeSheetSnapPoint => {
          if (point === 'fit' && (snapPointsMode === 'fit' || snapPointsMode === 'mixed'))
            return { type: 'fit' }
          const percent =
            snapPointsMode === 'percent' ||
            (snapPointsMode === 'mixed' &&
              typeof point === 'string' &&
              point.endsWith('%'))
          const value =
            percent && typeof point === 'string' ? Number(point.slice(0, -1)) : point
          if (
            typeof value !== 'number' ||
            !Number.isFinite(value) ||
            value < 0 ||
            (percent && value > 100)
          ) {
            throw new Error(`Invalid native Sheet snap point: ${String(point)}`)
          }
          if (snapPointsMode === 'fit')
            throw new Error('Native Sheet fit mode requires a fit snap point')
          return { type: percent ? 'percent' : 'height', value }
        })
      }, [snapPoints, snapPointsMode, props.dismissOnSnapToBottom])
      if (!points.length) throw new Error('Native Sheet requires a snap point')
      const position =
        open &&
        (sheetState.position < 0 ||
          (props.dismissOnSnapToBottom && sheetState.position === points.length))
          ? 0
          : sheetState.position
      if (open && (!Number.isInteger(position) || position >= points.length))
        throw new Error('Native Sheet position must select an authored snap point')
      const {
        defaultOpen,
        defaultPosition,
        unmountChildrenWhenHidden,
        children,
        ...rendererProps
      } = props
      return (
        <SheetNativeSystemContext.Provider value>
          <SheetProvider {...sheetState} onlyShowContainer>
            <Renderer
              {...rendererProps}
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
        </SheetNativeSystemContext.Provider>
      )
    }
  )
}

function IOSSheet({
  scope,
  dismissOnSnapToBottom,
  disableDrag,
  ...props
}: NativeSheetRendererProps) {
  const { frameSize } = useSheetContext(scope)
  return (
    <SystemPresentation
      {...props}
      kind="sheet"
      dismissible={dismissOnSnapToBottom ?? !disableDrag}
      disableDrag={disableDrag}
      fitHeight={frameSize}
    />
  )
}
