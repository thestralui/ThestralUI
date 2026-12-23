import { controlHost, nativeControlView } from '@thestralui/native'
import { getNativeCapabilities, View } from '@thestralui/core'
import { ScrollView } from '@thestralui/scroll-view'
import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { findNodeHandle, useWindowDimensions, useColorScheme } from 'react-native'
import type { SystemPresentationProps } from './system-presentation'

export function hasSystemPresentation(control: 'Sheet' | 'Popover' = 'Sheet') {
  return getNativeCapabilities().platform === 'ios' && !!controlHost(control)
}

function presentation(name: 'Sheet' | 'Popover' | 'Dialog') {
  return { Host: nativeControlView(name), name }
}
const presentations = {
  sheet: presentation('Sheet'),
  popover: presentation('Popover'),
  dialog: presentation('Dialog'),
}

export function SystemPresentation({
  kind,
  showsGrabber,
  dismissOnOverlayPress,
  label,
  onAppear,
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
  const android = getNativeCapabilities().platform === 'android'
  const window = useWindowDimensions()
  const dark = useColorScheme() === 'dark'
  const [measuredWidth, setMeasuredWidth] = useState(0)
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
  const { Host, name } = presentations[kind]
  const width = viewport?.width ?? window.width
  const height = viewport?.height ?? window.height
  if (android) {
    return (
      <Host
        ref={ref}
        dark={dark}
        style={{ position: 'absolute', width: 1, height: 1 }}
        open={open}
        cancelable={dismissible}
        dismissOnTouchOutside={dismissOnOverlayPress ?? dismissible}
        onRequestClose={() => {
          if (dismissible) onOpenChange(false)
        }}
        onDismiss={onDismiss}
        onViewport={({
          nativeEvent,
        }: {
          nativeEvent: { width: number; height: number }
        }) => {
          setViewport({ width: nativeEvent.width, height: nativeEvent.height })
          if (open) onAppear?.()
        }}
      >
        <View
          collapsable={false}
          accessibilityLabel={label}
          style={{ width, maxHeight: height }}
        >
          <ScrollView keyboardShouldPersistTaps="handled" flexGrow={0}>
            {children}
          </ScrollView>
        </View>
      </Host>
    )
  }
  if (!controlHost(name)) return null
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
        kind={kind === 'dialog' ? 'sheet' : kind}
        fitWidth={measuredWidth}
        showsGrabber={showsGrabber}
        dismissOnOverlayPress={dismissOnOverlayPress}
        open={open && (!needsAnchor || anchorTag !== undefined)}
        revision={revision}
        snapPoints={kind === 'dialog' ? [{ type: 'fit' }] : snapPoints}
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
        }) => {
          setViewport({ width: nativeEvent.width, height: nativeEvent.height })
          if (open) onAppear?.()
        }}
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
          {kind !== 'sheet' ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={(nextWidth, nextHeight) => {
                setMeasuredWidth(nextWidth)
                setMeasuredHeight(nextHeight)
              }}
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
