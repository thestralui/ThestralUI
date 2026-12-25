import {
  ControlInput,
  isThestralUIElement,
  type MessageCatalog,
  shouldRenderNativePlatform,
  useThemeScheme,
  View,
} from '@thestralui/core'
import * as React from 'react'
import { useSliderContext } from './constants'
import { getLabel, hasMinStepsBetweenValues } from './helpers'
import type { Slider } from './Slider'
import type { Direction, SliderProps, SliderTrackProps } from './types'

export const iosRangeThumbSize = 28

export function useSliderPlatform(props: SliderProps, count: number) {
  const platform = shouldRenderNativePlatform(props.native)
  const { onSlideStart, onSlideMove, onSlideEnd } = props
  const range = count > 1
  const iosRange = platform === 'ios' && range
  const systemSlider = !!platform && !iosRange
  const unsupportedGestures = !!(onSlideStart || onSlideMove || onSlideEnd)
  const customParts =
    process.env.NODE_ENV !== 'production' &&
    !!platform &&
    React.Children.toArray(props.children).some(
      (child) =>
        React.isValidElement<SliderTrackProps>(child) &&
        !!(child.props.style || child.props.backgroundColor || child.props.borderColor)
    )
  React.useEffect(() => {
    if (process.env.NODE_ENV === 'production') return
    if (customParts) {
      console.warn(
        '[ThestralUI] Native Slider uses platform styling. Omit native for custom tracks and thumbs.'
      )
    }
    if (!systemSlider) return
    if (unsupportedGestures) {
      console.warn(
        '[ThestralUI] Native Slider delivers onValueChange. Omit native for onSlideStart, onSlideMove and onSlideEnd.'
      )
    }
  }, [systemSlider, unsupportedGestures, customParts])

  return platform
}

function thumbOptions(children: React.ReactNode, SliderThumb: React.ElementType) {
  const labels: (string | undefined)[] = []
  const locks = new Set<number>()
  function collect(parts: React.ReactNode) {
    React.Children.forEach(parts, (child) => {
      if (
        !React.isValidElement<{
          children?: React.ReactNode
          index?: number
          disabled?: boolean
          'aria-label'?: string
          accessibilityLabel?: string
        }>(child)
      )
        return
      if (child.type === React.Fragment) collect(child.props.children)
      else if (
        child.type === SliderThumb ||
        child.props.index !== undefined ||
        (isThestralUIElement(child) &&
          child.type.staticConfig.displayName === 'SliderThumb')
      ) {
        const index = child.props.index ?? 0
        labels[index] = child.props['aria-label'] ?? child.props.accessibilityLabel
        if (child.props.disabled) locks.add(index)
      }
    })
  }
  collect(children)
  return { labels, locks }
}

export function IOSRangeParts({
  scope,
  count,
  children,
  parts: { Track: SliderTrack, TrackActive: SliderActive, Thumb: SliderThumb },
}: {
  scope?: string
  count: number
  children?: React.ReactNode
  parts: typeof Slider
}): React.ReactElement | null {
  const dark = useThemeScheme() === 'dark'
  const { orientation } = useSliderContext(scope)
  const { labels, locks } = thumbOptions(children, SliderThumb)
  return (
    <>
      <SliderTrack
        __scopeSlider={scope}
        {...(orientation === 'horizontal' ? { height: 4 } : { width: 4 })}
        borderRadius={2}
        backgroundColor="#78788033"
      >
        <SliderActive
          __scopeSlider={scope}
          backgroundColor={dark ? '#0A84FF' : '#007AFF'}
        />
      </SliderTrack>
      {Array.from({ length: count }, (_, index) => (
        <SliderThumb
          key={index}
          __scopeSlider={scope}
          index={index}
          aria-label={labels[index]}
          disabled={locks.has(index)}
          size={iosRangeThumbSize}
          width={iosRangeThumbSize}
          height={iosRangeThumbSize}
          circular
          backgroundColor="#FFFFFF"
          shadowColor="#000000"
          shadowOpacity={0.16}
          shadowRadius={3}
          shadowOffset={{ width: 0, height: 1 }}
        />
      ))}
    </>
  )
}

// UIKit provides a horizontal UISlider. Reserve the vertical layout box
// before rotating the real control so hit testing follows the track. Read
// the resolved height for percentage sizes and parent layout changes.
function VerticalUISlider({
  frame,
  children,
}: {
  frame: SliderProps
  children: React.ReactElement<React.ComponentProps<typeof ControlInput>>
}) {
  const [length, setLength] = React.useState(
    typeof frame.height === 'number' ? frame.height : 160
  )
  return (
    <View
      {...Object.fromEntries(
        Object.entries(frame).filter(([key]) =>
          /^(alignSelf|flex|position|margin|inset|left|right|top|bottom)/.test(key)
        )
      )}
      width={frame.width ?? 44}
      height={frame.height ?? 160}
      minWidth={44}
      maxWidth={frame.maxWidth ?? '100%'}
      justifyContent="center"
      style={frame.style}
      onLayout={(event) => {
        const { height } = event.nativeEvent.layout
        if (height > 0) setLength(height)
        frame.onLayout?.(event)
      }}
    >
      {React.cloneElement(children, {
        onLayout: undefined,
        direction: 'ltr',
        style: {
          width: length,
          maxWidth: length,
          height: 44,
          alignSelf: 'center',
          transform: [{ rotate: '-90deg' }],
        },
      })}
    </View>
  )
}

export function renderSystemSlider({
  sliderProps,
  SliderThumb,
  messages,
  composedRefs,
  values,
  disabled,
  min,
  lastTick,
  step,
  minStepsBetweenThumbs,
  direction,
  platform,
  snappedValue,
  updateValues,
  setValues,
}: {
  sliderProps: SliderProps
  SliderThumb: React.ElementType
  messages: MessageCatalog
  composedRefs: React.ComponentProps<typeof ControlInput>['ref']
  values: number[]
  disabled: boolean
  min: number
  lastTick: number
  step: number
  minStepsBetweenThumbs: number
  direction: Direction
  platform: NonNullable<ReturnType<typeof shouldRenderNativePlatform>>
  snappedValue(value: number): number
  updateValues(value: number, index: number): void
  setValues(values: number[]): void
}): React.ReactElement | null {
  const range = values.length > 1
  const { labels, locks } = thumbOptions(sliderProps.children, SliderThumb)
  const names = range ? labels : undefined
  const { name, value, orientation = 'horizontal' } = sliderProps
  // Coalesce samples at the same step within this binding. The owner's
  // rendered value can lag the drag, including when the thumb returns to it.
  let proposed: number | undefined
  const control = (
    <ControlInput
      component={range ? 'SliderRange' : 'Slider'}
      ref={composedRefs}
      label={sliderProps['aria-label'] ?? sliderProps.accessibilityLabel ?? name}
      testID={sliderProps.testID}
      onLayout={sliderProps.onLayout}
      layoutProps={
        platform === 'ios' && orientation === 'vertical' ? undefined : sliderProps
      }
      style={sliderProps.style}
      disabled={disabled || values.every((_, index) => locks.has(index))}
      value={range ? JSON.stringify(values) : (values[0] ?? min)}
      min={min}
      max={lastTick}
      step={step}
      minStepsBetweenThumbs={range ? minStepsBetweenThumbs : undefined}
      thumbLabels={
        names &&
        values.map((_, index) =>
          names[index]?.trim()
            ? names[index]
            : (getLabel(index, values.length, messages) ?? '')
        )
      }
      orientation={platform === 'android' ? orientation : 'horizontal'}
      direction={direction}
      onChange={(next, propose) => {
        if (!range) {
          const requested = Number(next)
          if (!Number.isFinite(requested)) return
          if (platform === 'ios' && value !== undefined) {
            const position = snappedValue(requested)
            if (position === proposed) return
            proposed = position
            setValues([position])
          } else updateValues(requested, 0)
          return
        }
        // Material reports all thumbs in a single edit. Never apply just
        // one endpoint of a rejected range or a previous field's edit.
        let positions: unknown
        try {
          positions = JSON.parse(String(next))
        } catch {
          return
        }
        if (
          !Array.isArray(positions) ||
          positions.length !== values.length ||
          !positions.every(Number.isFinite)
        )
          return
        const snapped = positions.map(snappedValue)
        // Material already filters unchanged native edits. A queued edit
        // back to the rendered range still supersedes the previous one.
        if (
          snapped.every(
            (x, i) => (!locks.has(i) || x === values[i]) && (!i || x >= snapped[i - 1])
          ) &&
          hasMinStepsBetweenValues(snapped, minStepsBetweenThumbs, step)
        ) {
          propose?.(JSON.stringify(snapped))
          setValues(snapped)
        }
      }}
    />
  )
  return platform === 'ios' && orientation === 'vertical' ? (
    <VerticalUISlider frame={sliderProps}>{control}</VerticalUISlider>
  ) : (
    control
  )
}
