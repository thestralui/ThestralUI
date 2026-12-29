import { useState, type ComponentType, type ReactNode } from 'react'

type Frame = {
  testID?: string
  style?: unknown
  onLayout?: unknown
  ref?: unknown
}

type SystemHost = ComponentType<Record<string, unknown>>

type Hosts = {
  NativeProgress: SystemHost
  NativeDivider: SystemHost
  NativeCard: SystemHost
}

type Native = {
  PixelRatio: { roundToNearestPixel(value: number): number }
  StyleSheet: { hairlineWidth: number }
  processColor(value: string): unknown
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
// A row may wrap even at the default font size. Native measurement includes
// the actual font, accessories and available width, including changes at runtime.
export function useRowSize(minimum: number) {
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

// UIKit's inset grouped section shape and elevation are shared by both
// the content host and the separate shadow-casting surface.
const groupedCard = {
  corner: 10,
  elevationInk: 'black',
  opacity: 0.18,
  offset: 2,
  blur: 6,
}

export function createSystemComponents(
  { NativeProgress, NativeDivider, NativeCard }: Hosts,
  native: Native,
  android: () => boolean,
  hasSwiftDivider: () => boolean,
  platformColor: (name: string) => unknown,
  SystemControlFrame: ComponentType<{ children?: ReactNode; style?: unknown }>,
  View: ComponentType<{ style?: unknown; accessible: boolean }>
) {
  function renderProgress(
    dark: boolean,
    {
      ref,
      style,
      onLayout,
      tint,
      track,
      ...props
    }: Frame & {
      value: number | null
      tint?: string
      track?: string
      trackThickness?: number
    }
  ) {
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
              ? native.PixelRatio.roundToNearestPixel(props.trackThickness ?? 4)
              : Math.max(24, props.trackThickness ?? 0),
          },
          style,
          clearSurface,
          { overflow: 'visible' },
        ]}
        configuration={{ ...props, dark, indeterminate: props.value == null }}
        tint={tint == null ? undefined : native.processColor(tint)}
        track={track == null ? undefined : native.processColor(track)}
      />
    )
  }

  function renderSeparator(
    dark: boolean,
    {
      vertical,
      opaque,
      style,
      ...props
    }: Frame & { vertical?: boolean; opaque?: boolean }
  ) {
    const thickness = android()
      ? native.PixelRatio.roundToNearestPixel(1)
      : native.StyleSheet.hairlineWidth
    const frame = vertical
      ? { alignSelf: 'stretch' as const, width: thickness }
      : { ...fill, flexShrink: 1, height: thickness }
    if (!android() && (opaque || !hasSwiftDivider())) {
      return (
        <View
          {...props}
          accessible={false}
          style={[
            frame,
            style,
            {
              backgroundColor: platformColor(
                opaque ? 'opaqueSeparatorColor' : 'separatorColor'
              ),
            },
          ]}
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

  function renderCard(
    dark: boolean,
    { variant, style, ...props }: Frame & { variant: string; children?: ReactNode }
  ) {
    if (!android()) {
      // An inset-grouped section uses a semantic fill that follows system
      // appearance and contrast changes, including elevated presentations.
      const corners = {
        borderRadius: groupedCard.corner,
        borderTopLeftRadius: groupedCard.corner,
        borderTopRightRadius: groupedCard.corner,
        borderBottomLeftRadius: groupedCard.corner,
        borderBottomRightRadius: groupedCard.corner,
        borderCurve: 'continuous' as const,
      }
      const backgroundColor = platformColor('secondarySystemGroupedBackgroundColor')
      const elevated = variant === 'elevated'
      return (
        <SystemControlFrame
          {...props}
          style={[
            style,
            corners,
            { backgroundColor: elevated ? 'transparent' : backgroundColor },
            variant === 'outlined' && {
              borderWidth: native.StyleSheet.hairlineWidth,
              borderColor: platformColor('separatorColor'),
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

  return { renderProgress, renderCard, renderSeparator }
}
