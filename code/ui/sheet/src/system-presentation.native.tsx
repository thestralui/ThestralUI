import { useThemeScheme, View } from '@thestralui/core'
import { ScrollView } from '@thestralui/scroll-view'
import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type ComponentType,
} from 'react'
import { findNodeHandle, Platform, useWindowDimensions } from 'react-native'
import type { SystemPresentationProps } from './system-presentation'

let host: ComponentType<any> | null = null

export function hasSystemPresentation() {
  if (host) return true
  if (
    Platform.OS !== 'ios' ||
    !(globalThis as any).expo?.modules?.ThestralPresentation?.contentAvailable
  )
    return false
  try {
    host = require('expo-modules-core').requireNativeViewManager(
      'ThestralPresentation',
      'PresentationContentView'
    )
  } catch {
    return false
  }
  return !!host
}

export function SystemPresentation({
  kind,
  open,
  onOpenChange,
  onDismiss,
  onPositionChange,
  anchorRef,
  anchorID,
  anchorRect,
  snapPoints,
  fitHeight,
  position = 0,
  dismissible = true,
  disableDrag = false,
  children,
  ref,
}: SystemPresentationProps) {
  const Host = host
  const window = useWindowDimensions()
  const scheme = useThemeScheme()
  const [viewport, setViewport] = useState<{ width: number; height: number }>()
  const [measuredHeight, setMeasuredHeight] = useState(0)
  const [revision, acknowledge] = useReducer((value: number) => value + 1, 0)
  const [anchorTag, setAnchorTag] = useState<number | null>()
  const needsAnchor = !anchorID && !anchorRect && !!anchorRef
  useLayoutEffect(() => {
    if (open && needsAnchor) {
      const source = anchorRef.current as Parameters<typeof findNodeHandle>[0]
      setAnchorTag(source ? findNodeHandle(source) : null)
    } else {
      setAnchorTag(undefined)
    }
  }, [anchorRef, needsAnchor, open])
  const removed = useRef(false)
  useEffect(() => {
    if (removed.current) {
      removed.current = false
      if (!open) onDismiss?.()
    }
  }, [revision, open, onDismiss])
  if (!Host) return null
  const width =
    viewport?.width ?? (kind === 'popover' ? Math.min(360, window.width) : window.width)
  const height = viewport?.height ?? window.height
  return (
    <View
      position="absolute"
      width={1}
      height={1}
      pointerEvents="box-none"
      overflow="hidden"
    >
      <Host
        ref={ref}
        style={{ position: 'absolute', width, height }}
        pointerEvents="box-none"
        kind={kind}
        appearance={scheme}
        open={open && (!needsAnchor || anchorTag !== undefined)}
        revision={revision}
        snapPoints={snapPoints}
        position={Math.max(0, position)}
        fitHeight={fitHeight ?? measuredHeight}
        dismissible={dismissible}
        disableDrag={disableDrag}
        anchorID={anchorID}
        anchorTag={anchorTag}
        anchorRect={anchorRect}
        onViewport={({
          nativeEvent,
        }: {
          nativeEvent: { width: number; height: number }
        }) => setViewport({ width: nativeEvent.width, height: nativeEvent.height })}
        onSelectedPosition={({ nativeEvent }: { nativeEvent: { position: number } }) => {
          onPositionChange?.(nativeEvent.position)
          acknowledge()
        }}
        onRemoved={({ nativeEvent }: { nativeEvent: { interactive: boolean } }) => {
          removed.current = true
          if (nativeEvent.interactive) onOpenChange(false)
          acknowledge()
        }}
      >
        {/* Fabric positions this child within the host before UIKit reparents it.
          Matching the viewport keeps its physical origin at zero in either direction. */}
        <View collapsable={false} style={{ width, height }}>
          {kind === 'popover' ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={(_, nextHeight) => setMeasuredHeight(nextHeight)}
            >
              {children}
            </ScrollView>
          ) : (
            children
          )}
        </View>
      </Host>
    </View>
  )
}
