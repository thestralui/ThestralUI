import { getNativeCapabilities } from '@thestralui/constants'
import { loadGlassModules } from '@thestralui/native'
import { type ComponentType, useReducer, useState } from 'react'
import { PixelRatio, processColor, StyleSheet } from 'react-native'
import { View, type ViewProps } from './views/View'
import { useThemeScheme } from './hooks/useThemeName'
import { hooks } from './setupHooks'
import type {
  DisclosureProps,
  SystemCardProps,
  SystemControlFrameProps,
  SystemEmptyProps,
  SystemListItemProps,
  SystemProgressProps,
  SystemSeparatorProps,
  SystemShapeProps,
  SystemTabsProps,
  SystemTextPlaceholderProps,
} from './systemComponents'

const {
  NativeProgress,
  NativeAccordion,
  NativeCollapsible,
  NativeListItem,
  NativeDivider,
  NativeCard,
  NativeTabs,
  NativeSegments,
} = loadGlassModules()

export const {
  SystemEmpty,
  SystemShape,
  SystemTextPlaceholder,
}: {
  SystemEmpty: ComponentType<SystemEmptyProps>
  SystemShape: ComponentType<SystemShapeProps>
  SystemTextPlaceholder: ComponentType<SystemTextPlaceholderProps>
} = loadGlassModules()

// Yoga must lay out the inset content box. Padding on an Expo view alone
// cannot inset a UIKit or Material control that fills the view's bounds.
export function SystemControlFrame({ ref, style, ...props }: SystemControlFrameProps) {
  const Host = hooks.getBaseViews?.().View ?? View
  return <Host {...props} ref={ref} style={style} />
}

const fill = { width: '100%', maxWidth: '100%' } as const
// The platform draws the track, fill and corners. A skin behind the host
// would show through translucent track gaps and rounded corners.
const clearSurface = {
  backgroundColor: 'transparent',
  borderRadius: 0,
  borderTopLeftRadius: 0,
  borderTopRightRadius: 0,
  borderBottomLeftRadius: 0,
  borderBottomRightRadius: 0,
}
const android = () => getNativeCapabilities().platform === 'android'

export function SystemProgress({
  ref,
  style,
  onLayout,
  tint,
  track,
  ...props
}: SystemProgressProps) {
  const dark = useThemeScheme() === 'dark'
  // UIKit assigns the identifier to the control inside the Expo view.
  // Keep a single target for accessibility tools and UI automation.
  return (
    <NativeProgress
      ref={ref}
      accessible={false}
      testID={android() ? props.testID : undefined}
      onLayout={onLayout}
      style={[
        fill,
        // UIProgressView exposes a 24-point accessibility frame centered
        // on its thin track. Reserve that space inside the parent.
        {
          height: android()
            ? PixelRatio.roundToNearestPixel(props.trackThickness ?? 4)
            : Math.max(24, props.trackThickness ?? 0),
        },
        style,
        clearSurface,
        { overflow: 'visible' },
      ]}
      configuration={{ ...props, dark, indeterminate: props.value == null }}
      tint={tint == null ? undefined : processColor(tint)}
      track={track == null ? undefined : processColor(track)}
    />
  )
}

// A row may wrap even at the default font size. Native measurement includes
// the actual font, accessories and available width, including changes at runtime.
function useRowSize(minimum: number) {
  const [height, setHeight] = useState(0)
  return {
    style: {
      alignSelf: 'stretch',
      maxWidth: '100%',
      minHeight: Math.max(height, minimum),
    },
    onInputSize: ({ nativeEvent }: { nativeEvent: { height: number } }) => {
      if (nativeEvent.height > 0) setHeight(nativeEvent.height)
    },
  }
}

export function SystemDisclosure({
  component,
  testID,
  ref,
  style,
  onLayout,
  onPress,
  ...props
}: DisclosureProps) {
  const Host = component === 'Accordion' ? NativeAccordion : NativeCollapsible
  const dark = useThemeScheme() === 'dark'
  const material = android()
  const row = useRowSize(material ? 56 : 44)
  const interactive = !!onPress && !props.locked && !props.disabled
  return (
    <Host
      ref={ref}
      accessible={false}
      testID={material ? testID : undefined}
      onLayout={onLayout}
      style={[row.style, style]}
      onInputSize={row.onInputSize}
      configuration={{
        ...props,
        dark,
        testID,
        direction: props.direction ?? (hooks.getBaseViews?.().isRTL ? 'rtl' : 'ltr'),
        ...(material && {
          title: props.label,
          heading: component === 'Accordion',
          interactive,
        }),
      }}
      onActivate={interactive ? onPress : undefined}
    />
  )
}

export function SystemListItem({
  ref,
  style,
  onLayout,
  onPress,
  ...props
}: SystemListItemProps) {
  const dark = useThemeScheme() === 'dark'
  const row = useRowSize(
    android() ? (props.subtitle ? 72 : 56) : props.subtitle ? 60 : 44
  )
  return (
    <NativeListItem
      ref={ref}
      accessible={false}
      testID={android() ? props.testID : undefined}
      onLayout={onLayout}
      style={[row.style, style]}
      onInputSize={row.onInputSize}
      configuration={{
        ...props,
        dark,
        interactive: !!onPress,
        direction: props.direction ?? (hooks.getBaseViews?.().isRTL ? 'rtl' : 'ltr'),
      }}
      onActivate={props.disabled ? undefined : onPress}
    />
  )
}

export function SystemSeparator({
  vertical,
  opaque,
  style,
  ...props
}: SystemSeparatorProps) {
  const dark = useThemeScheme() === 'dark'
  const thickness = android()
    ? PixelRatio.roundToNearestPixel(1)
    : StyleSheet.hairlineWidth
  const frame = vertical
    ? { alignSelf: 'stretch' as const, width: thickness }
    : { ...fill, flexShrink: 1, height: thickness }
  if (
    !android() &&
    (opaque || !getNativeCapabilities().modules.ThestralComponents?.swiftDivider)
  ) {
    // PlatformColor only exists in React Native, not the static evaluation host.
    const { PlatformColor } = require('react-native') as typeof import('react-native')
    return (
      <View
        {...props}
        accessible={false}
        style={
          [
            frame,
            style,
            {
              backgroundColor: PlatformColor(
                opaque ? 'opaqueSeparatorColor' : 'separatorColor'
              ),
            },
          ] as ViewProps['style']
        }
      />
    )
  }
  return (
    <NativeDivider
      {...props}
      accessible={false}
      style={[frame, style]}
      configuration={{ vertical: !!vertical, dark, testID: props.testID }}
    />
  )
}

// UIKit's inset grouped section shape and elevation are shared by both
// the content host and the separate shadow-casting surface.
const groupedCard = {
  corner: 10,
  elevationInk: 'black',
  opacity: 0.18,
  offset: 2,
  blur: 6,
}

export function SystemCard({ variant, style, ...props }: SystemCardProps) {
  const dark = useThemeScheme() === 'dark'
  if (!android()) {
    // An inset-grouped section uses a semantic fill that follows system
    // appearance and contrast changes, including elevated presentations.
    const { PlatformColor } = require('react-native') as typeof import('react-native')
    const corners = {
      borderRadius: groupedCard.corner,
      borderTopLeftRadius: groupedCard.corner,
      borderTopRightRadius: groupedCard.corner,
      borderBottomLeftRadius: groupedCard.corner,
      borderBottomRightRadius: groupedCard.corner,
      borderCurve: 'continuous' as const,
    }
    const backgroundColor = PlatformColor('secondarySystemGroupedBackgroundColor')
    const elevated = variant === 'elevated'
    return (
      <SystemControlFrame
        {...props}
        style={[
          style,
          corners,
          { backgroundColor: elevated ? 'transparent' : backgroundColor },
          variant === 'outlined' && {
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: PlatformColor('separatorColor'),
          },
          elevated && {
            shadowColor: groupedCard.elevationInk,
            shadowOpacity: groupedCard.opacity,
            shadowOffset: { width: 0, height: groupedCard.offset },
            shadowRadius: groupedCard.blur,
          },
        ]}
      >
        {/* Fabric sets a circular shadowPath for opaque views, even with a
            continuous border curve. Let UIKit shadow the actual fill instead. */}
        {elevated && (
          <SystemControlFrame
            style={{
              ...corners,
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor,
              pointerEvents: 'none',
            }}
          />
        )}
        {props.children}
      </SystemControlFrame>
    )
  }
  return (
    <NativeCard
      {...props}
      style={[style, clearSurface]}
      configuration={{ dark, variant, testID: props.testID }}
    />
  )
}

// The Glass segmented control and in-page Tabs share one controlled selection
// binding. Reconcile even when the owner rejects a native edit.
export function SystemTabs({
  ref,
  style,
  onLayout,
  onValueChange,
  ...props
}: SystemTabsProps) {
  const dark = useThemeScheme() === 'dark'
  const material = android()
  const Host = material ? NativeTabs : NativeSegments
  const [height, setHeight] = useState(material ? 48 : 44)
  const [revision, reconcile] = useReducer((n: number) => n + 1, 0)
  const disabled = props.disabled || !props.options.length
  return (
    <Host
      ref={ref}
      accessible={false}
      testID={android() ? props.testID : undefined}
      onLayout={onLayout}
      style={[{ alignSelf: 'stretch', height, maxWidth: '100%' }, style]}
      configuration={{
        ...props,
        ...(material && { dark, scheme: dark ? 'dark' : 'light' }),
        disabled,
        revision,
        kind: 'segments',
        direction: props.direction ?? (hooks.getBaseViews?.().isRTL ? 'rtl' : 'ltr'),
      }}
      {...(!material && {
        onInputSize: ({ nativeEvent }: { nativeEvent: { height: number } }) => {
          if (nativeEvent.height > 0) setHeight(nativeEvent.height)
        },
      })}
      onInputChange={({ nativeEvent }: { nativeEvent: { value: string } }) => {
        if (
          !disabled &&
          props.options.some((item) => item.value === nativeEvent.value && !item.disabled)
        )
          onValueChange(nativeEvent.value)
        reconcile()
      }}
    />
  )
}
