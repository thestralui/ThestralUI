import { ControlInput } from '../../../styling/controlInput'
import { getVariableValue } from '../../../styling/createVariable'
import { isThestralUIElement } from '../../../styling/isThestralUIElement'
import { useTheme } from '../../../styling/theme/useTheme'
import type { sliderMessages } from '../../../behaviors/messages/en'
import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { View } from '../../../styling/types/native-view'
import * as React from 'react'
import {
  processColor,
  StyleSheet,
  type ViewStyle,
} from '../../../styling/ports/native-host'
import { useSliderContext } from './slider.constants'
import { getLabel, hasMinStepsBetweenValues } from './slider.helpers'
import type { Slider } from './slider.parts'
import type { Direction, SliderProps } from './slider.types'

export const iosRangeThumbSize = 28

// System colors used by the drawn range when no per-part tint is supplied.
const iosRangePalette = {
  track: '#78788033',
  active: { dark: '#0A84FF', light: '#007AFF' },
  thumb: '#FFFFFF',
  shadow: '#000000',
}

function trackRadius(thickness: number) {
  return thickness / 2
}

type SliderPart = {
  children?: React.ReactNode
  index?: number
  disabled?: boolean
  size?: number | string | boolean
  width?: number | string
  height?: number | string
  style?: ViewStyle
  bg?: string
  backgroundColor?: string
  'aria-label'?: string
  accessibilityLabel?: string
  'aria-valuetext'?: string
  accessibilityValue?: { text?: string }
  accessibilityHint?: string
  'aria-labelledby'?: string
  accessibilityLabelledBy?: string | string[]
}

// Native controls use their own dimensions until a size is requested.
// Named rungs match the thumb diameter and track height of the Slider skin.
const dimensions = {
  xs: [16, 4],
  sm: [20, 5],
  md: [20, 6],
  lg: [24, 7],
  xl: [28, 8],
} as const
function length(input: unknown, track = false) {
  if (input === true) input = 'md'
  if (typeof input === 'string' && Object.hasOwn(dimensions, input))
    return dimensions[input as keyof typeof dimensions][track ? 1 : 0]
  if (input == null || input === false) return
  const points =
    typeof input === 'number' ? input : Number(getVariableValue(input, 'size'))
  return Number.isFinite(points) && points > 0 ? points : undefined
}

function tint(value?: string) {
  const color = value == null ? undefined : processColor(value)
  return typeof color === 'number' ? color | 0 : undefined
}

export function useSliderPlatform(
  props: SliderProps,
  parts: {
    Thumb: React.ElementType
    Track: React.ElementType
    TrackActive: React.ElementType
  }
) {
  const theme = useTheme()
  const platform = shouldRenderNativePlatform(props.native)
  if (!platform) return null
  const labels: (string | undefined)[] = []
  const thumbs: NonNullable<
    React.ComponentProps<typeof ControlInput>['thumbs']
  >[number][] = []
  const locks = new Set<number>()
  const vertical = props.orientation === 'vertical'
  let thumbSize = length(props.size)
  let trackHeight = typeof props.size === 'number' ? undefined : length(props.size, true)
  let track: string | undefined
  let active: string | undefined
  let thumb: string | undefined

  function resolveColor(value: unknown) {
    return typeof value === 'string'
      ? String(theme[value]?.val ?? getVariableValue(value, 'color'))
      : undefined
  }

  function collect(children: React.ReactNode) {
    React.Children.forEach(children, (child) => {
      if (!React.isValidElement<SliderPart>(child)) return
      const part = child.props
      if (child.type === React.Fragment) return collect(part.children)
      const name = isThestralUIElement(child) && child.type.staticConfig.displayName
      const style = StyleSheet.flatten(part.style)
      const background = part.backgroundColor ?? part.bg ?? style?.backgroundColor
      const color = resolveColor(background)
      if (child.type === parts.Track || name === 'SliderTrack') {
        const axis = vertical ? 'width' : 'height'
        trackHeight =
          length(part[axis] ?? style?.[axis]) ?? length(part.size, true) ?? trackHeight
        track = color
        collect(part.children)
      } else if (
        child.type === parts.TrackActive ||
        name === 'SliderTrackActive' ||
        name === 'SliderActive'
      ) {
        active = color
      } else if (
        child.type === parts.Thumb ||
        part.index !== undefined ||
        name === 'SliderThumb'
      ) {
        const index = part.index ?? 0
        labels[index] = part['aria-label'] ?? part.accessibilityLabel
        if (part.disabled) locks.add(index)
        const reference = part['aria-labelledby'] ?? part.accessibilityLabelledBy
        thumbs[index] = {
          valueText: part['aria-valuetext'] ?? part.accessibilityValue?.text,
          hint: part.accessibilityHint,
          labelledBy: Array.isArray(reference) ? reference[0] : reference,
        }
        // Material shares its appearance across the entire set of handles.
        if (index === 0) {
          thumbSize =
            length(
              part.width ?? style?.width ?? part.height ?? style?.height ?? part.size
            ) ?? thumbSize
          thumb = color
        }
      }
    })
  }
  collect(props.children)
  active ??= resolveColor(props.tint)
  return { platform, labels, thumbs, locks, thumbSize, trackHeight, thumb, track, active }
}

type SystemParts = NonNullable<ReturnType<typeof useSliderPlatform>>

export function IOSRangeParts({
  scope,
  count,
  systemParts,
  parts: { Track: SliderTrack, TrackActive: SliderActive, Thumb: SliderThumb },
}: {
  scope?: string
  count: number
  systemParts: SystemParts
  parts: typeof Slider
}): React.ReactElement | null {
  const dark = useThemeScheme() === 'dark'
  const { orientation } = useSliderContext(scope)
  const {
    labels,
    locks,
    thumbs,
    thumbSize = iosRangeThumbSize,
    trackHeight = 4,
    track,
    active,
    thumb,
  } = systemParts
  return (
    <>
      <SliderTrack
        __scopeSlider={scope}
        {...(orientation === 'horizontal'
          ? { height: trackHeight }
          : { width: trackHeight })}
        borderRadius={trackRadius(trackHeight)}
        backgroundColor={track ?? iosRangePalette.track}
      >
        <SliderActive
          __scopeSlider={scope}
          backgroundColor={active ?? iosRangePalette.active[dark ? 'dark' : 'light']}
        />
      </SliderTrack>
      {Array.from({ length: count }, (_, index) => (
        <SliderThumb
          key={index}
          __scopeSlider={scope}
          index={index}
          aria-label={labels[index]}
          aria-valuetext={thumbs[index]?.valueText}
          aria-labelledby={thumbs[index]?.labelledBy}
          accessibilityHint={thumbs[index]?.hint}
          disabled={locks.has(index)}
          size={thumbSize}
          width={thumbSize}
          height={thumbSize}
          circular
          backgroundColor={thumb ?? iosRangePalette.thumb}
          shadowColor={iosRangePalette.shadow}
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
  systemParts,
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
  systemParts: SystemParts
  messages: typeof sliderMessages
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
  const { labels, locks, thumbs, thumbSize, trackHeight, thumb, track, active } =
    systemParts
  const names = range ? labels : undefined
  const { name, value, orientation = 'horizontal' } = sliderProps
  // Coalesce samples at the same step within this binding. The owner's
  // rendered value can lag the drag, including when the thumb returns to it.
  let proposed: number | undefined
  const control = (
    <ControlInput
      component={range ? 'SliderRange' : 'Slider'}
      ref={composedRefs}
      label={
        (!range && labels[0]) ||
        sliderProps['aria-label'] ||
        sliderProps.accessibilityLabel ||
        name
      }
      thumbSize={thumbSize}
      trackHeight={trackHeight}
      sliderThumbTint={tint(thumb)}
      sliderTrackTint={tint(track)}
      sliderActiveTint={tint(active)}
      thumbs={values.map((_, index) => thumbs[index] ?? {})}
      disabledThumbs={
        range
          ? values.flatMap((_, index) => (locks.has(index) ? [index] : []))
          : undefined
      }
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
      onSlide={
        sliderProps.onSlideStart || sliderProps.onSlideMove || sliderProps.onSlideEnd
          ? (event, phase, position) => {
              if (phase === 'start') sliderProps.onSlideStart?.(event, position, 'thumb')
              if (phase === 'move') sliderProps.onSlideMove?.(event, position)
              if (phase === 'end') sliderProps.onSlideEnd?.(event, position)
            }
          : undefined
      }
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
