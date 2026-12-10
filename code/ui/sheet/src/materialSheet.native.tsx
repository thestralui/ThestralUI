import { getVariableValue, useTheme, View } from '@thestralui/core'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Dimensions, UIManager, useWindowDimensions } from 'react-native'
import type { FormSheetProps } from 'react-native-screens/experimental'
import type { NativeSheetRenderer, NativeSheetRendererProps, SheetProps } from './types'
import { useSafeAreaInsets } from './useSafeAreaInsets'

// A standalone Material FormSheet measures its React content for a fit detent,
// then places its native drag handle inside that same height. Reserve the
// standard Material minimum touch target once so the last row is visible.
const materialSheetMetrics = { dragHandleHeight: 48 } as const

let BackdropAnchor:
  | React.ComponentType<{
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
  children,
  ref,
  'aria-label': label,
}: NativeSheetRendererProps & { Host: React.ComponentType<FormSheetProps> }) {
  const { height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  // Fit content includes the grabber reservation. Keep that measured height
  // within both the app window and the system bars of the Material dialog.
  const screenHeight = Dimensions.get('screen').height
  const maxFitHeight = Math.max(
    0,
    Math.min(height, screenHeight - (insets?.top ?? 0) - (insets?.bottom ?? 0))
  )
  const theme = useTheme()
  const backgroundColor = getVariableValue(theme.surface ?? theme.background)
  const [generation, setGeneration] = useState(0)
  const openRef = useRef(open)
  useLayoutEffect(() => {
    openRef.current = open
  }, [open])
  const detents = useMemo(() => {
    if (snapPoints[0].type === 'fit') return 'fitToContents' as const
    return snapPoints
      .map((p, index) => ({
        index,
        value:
          p.type === 'percent'
            ? p.value / 100
            : p.type === 'height'
              ? p.value / height
              : 1,
      }))
      .sort((a, b) => a.value - b.value)
  }, [snapPoints, height])
  const fit = detents === 'fitToContents'
  // A fractional detent positions a window over the maximum Yoga frame. Bound
  // React content to the current detent, including the native grabber and bars,
  // so a fixed action after a flexing scroller stays inside the visible window.
  const fraction = fit ? 1 : (detents.find((p) => p.index === position)?.value ?? 1)
  const visibleContentHeight = Math.max(
    0,
    Math.min(maxFitHeight, screenHeight * fraction - (insets?.bottom ?? 0)) -
      materialSheetMetrics.dragHandleHeight
  )
  return (
    <Host
      key={generation}
      isOpen={open}
      detents={fit ? detents : detents.map((p) => Math.min(1, Math.max(0.01, p.value)))}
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
      onNativeDismiss={() => onOpenChange(false)}
      onDidDisappear={() => {
        if (openRef.current) setGeneration((current) => current + 1)
        else onDismiss()
      }}
      onDetentChanged={({ nativeEvent }) => {
        if (!fit && detents[nativeEvent.index])
          onPositionChange(detents[nativeEvent.index].index)
      }}
    >
      <View
        ref={ref}
        accessibilityViewIsModal
        accessibilityLabel={label}
        style={
          fit
            ? {
                paddingBottom: materialSheetMetrics.dragHandleHeight,
                maxHeight: maxFitHeight,
              }
            : { flex: 1, maxHeight: visibleContentHeight }
        }
      >
        {BackdropAnchor && (
          <BackdropAnchor style={{ position: 'absolute', width: 0, height: 0 }} />
        )}
        {children}
      </View>
    </Host>
  )
}
