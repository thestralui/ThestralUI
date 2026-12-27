import { SystemTabs } from '@thestralui/web'
import { useControlTypography } from './useControlTypography'
import { nativeControlView } from '@thestralui/native'
import { useDirection } from '@thestralui/use-direction'
import { useId, useLayoutEffect, useReducer, useRef, useState } from 'react'
import {
  I18nManager,
  StyleSheet,
  type NativeSyntheticEvent,
  type ViewStyle,
} from 'react-native'
import { inputRange } from './inputControlModel'
import type {
  SystemColorWellProps,
  SystemDatePickerProps,
  SystemPickerProps,
  SystemSegmentedControlProps,
  SystemSliderProps,
  SystemStepperProps,
  SystemToggleProps,
} from './inputControlTypes'
import { nativeGlassLayout } from './nativeAppearance'

const Picker = nativeControlView('SystemPicker')
const inputControls = {
  menu: Picker,
  wheel: Picker,
  inline: Picker,
  date: nativeControlView('SystemDatePicker'),
  slider: nativeControlView('SystemSlider'),
  stepper: nativeControlView('SystemStepper'),
  toggle: nativeControlView('SystemToggle'),
  color: nativeControlView('SystemColorWell'),
} as const
type Size = { width: number; height: number }
type Value = string | number | boolean
type Common = Pick<
  SystemPickerProps,
  'typographyRole' | 'label' | 'disabled' | 'direction' | 'style' | 'testID'
>

function InputHost<T extends Value>({
  kind,
  common,
  config,
  change,
  initial,
  stretch = false,
}: {
  kind: keyof typeof inputControls
  common: Common
  config: {
    value: T
    options?: SystemPickerProps['options']
    min?: number
    max?: number
  } & Record<string, unknown>
  change: (value: T, sliderEventCount?: number) => void
  initial: Size
  stretch?: boolean
}) {
  const NativeInput = inputControls[kind]
  const instance = useId()
  const mounted = useRef(false)
  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const typography = useControlTypography(common.typographyRole)
  const direction = useDirection(common.direction, I18nManager.isRTL ? 'rtl' : 'ltr')
  const [size, setSize] = useState(initial)
  // Reconcile the native edit even when the owner rejects it or snaps it to the previous value.
  const [revision, reconcile] = useReducer((n: number) => n + 1, 0)
  const disabled =
    !!common.disabled ||
    config.options?.length === 0 ||
    (config.min != null && config.min === config.max)
  const frame: ViewStyle = stretch
    ? { alignSelf: 'stretch', height: size.height }
    : { width: size.width, height: size.height, maxWidth: '100%' }
  return (
    <NativeInput
      accessible={false}
      configuration={{
        ...config,
        ...(config.options && { stepContext: instance }),
        typography: common.typographyRole ? typography.token : undefined,
        kind,
        label: common.label,
        disabled,
        testID: common.testID,
        direction,
        revision,
      }}
      style={[frame, nativeGlassLayout(StyleSheet.flatten(common.style) ?? {}, true)]}
      onInputSize={({ nativeEvent }: NativeSyntheticEvent<Size>) =>
        setSize((previous) =>
          previous.width === nativeEvent.width && previous.height === nativeEvent.height
            ? previous
            : { width: nativeEvent.width, height: nativeEvent.height }
        )
      }
      onInputChange={({
        nativeEvent,
      }: NativeSyntheticEvent<{
        value: T
        stepContext?: string
        sliderID?: string
        sliderEventCount?: number
      }>) => {
        if (
          !mounted.current ||
          (nativeEvent.stepContext != null && nativeEvent.stepContext !== instance)
        )
          return
        if (nativeEvent.sliderID != null && nativeEvent.sliderID !== config.sliderID)
          return
        if (
          !disabled &&
          (!config.options ||
            config.options.some(
              (item) => item.value === nativeEvent.value && !item.disabled
            ))
        ) {
          if (nativeEvent.sliderEventCount == null) change(nativeEvent.value)
          else change(nativeEvent.value, nativeEvent.sliderEventCount)
        }
        if (nativeEvent.sliderEventCount == null) reconcile()
      }}
    />
  )
}

export function SystemPicker(props: SystemPickerProps) {
  const kind = props.presentation ?? 'menu'
  const height =
    kind === 'wheel' ? 216 : kind === 'inline' ? 48 * props.options.length : 44
  return (
    <InputHost
      // A presented menu can outlive the field whose choices it displays.
      key={JSON.stringify([kind, props.testID, kind === 'menu' && props.label])}
      kind={kind}
      common={props}
      config={{
        value: props.value,
        options: props.options,
        inlineIndicator: props.inlineIndicator,
      }}
      initial={{ width: 160, height }}
      stretch={kind !== 'menu'}
      change={props.onValueChange}
    />
  )
}

export function SystemSegmentedControl(props: SystemSegmentedControlProps) {
  const typography = useControlTypography(props.typographyRole)
  const direction = useDirection(props.direction, I18nManager.isRTL ? 'rtl' : 'ltr')
  return (
    <SystemTabs
      {...props}
      direction={direction}
      typography={props.typographyRole ? typography.token : undefined}
      style={nativeGlassLayout(StyleSheet.flatten(props.style) ?? {}, true)}
    />
  )
}

export function SystemDatePicker(props: SystemDatePickerProps) {
  const { presentation = 'compact', mode = 'date' } = props
  const [initialDate] = useState(Date.now)
  const finite = (date?: Date) =>
    date && Number.isFinite(date.getTime()) ? date.getTime() : undefined
  const min = finite(props.minimumDate)
  const upper = finite(props.maximumDate)
  const max = min != null && upper != null ? Math.max(min, upper) : upper
  const bounded = Math.min(
    max ?? Infinity,
    Math.max(min ?? -Infinity, finite(props.value) ?? min ?? max ?? initialDate)
  )
  return (
    <InputHost
      key={presentation}
      kind="date"
      common={props}
      config={{ value: bounded, minimumDate: min, maximumDate: max, presentation, mode }}
      change={(ms: number) => {
        if (finite(new Date(ms)) != null) props.onValueChange(new Date(ms))
      }}
      initial={{
        width: 180,
        height: presentation === 'wheels' ? 216 : presentation === 'inline' ? 350 : 44,
      }}
      stretch={presentation !== 'compact'}
    />
  )
}

export function SystemSlider(props: SystemSliderProps) {
  const range = inputRange(props.value, props.min, props.max, props.step)
  // UIKit needs the last reachable tick as its upper bound. A partial
  // interval would leave a movable thumb even when only the minimum fits.
  const max = range.step
    ? inputRange(range.max, range.min, range.max, range.step).value
    : range.max
  const sliderID = useId()
  // Capture the acknowledgement with the owner's value. Measuring the
  // native input must not acknowledge an edit on the owner's behalf.
  const [events] = useState(() => {
    let count = 0
    return {
      get count() {
        return count
      },
      record(next: number) {
        count = next
      },
    }
  })
  return (
    <InputHost
      kind="slider"
      common={props}
      config={{ ...range, max, sliderID, sliderEventCount: events.count }}
      stretch
      initial={{ width: 180, height: 44 }}
      change={(value, eventCount) => {
        if (eventCount != null) events.record(eventCount)
        props.onValueChange(inputRange(value, range.min, range.max, range.step).value)
      }}
    />
  )
}

export function SystemStepper(props: SystemStepperProps) {
  const range = inputRange(props.value, props.min, props.max, props.step ?? 1)
  return (
    <InputHost
      kind="stepper"
      common={props}
      config={{ ...range, showValue: props.showValue === true }}
      initial={{ width: props.showValue ? 132 : 100, height: 44 }}
      change={(value) =>
        props.onValueChange(inputRange(value, range.min, range.max, range.step).value)
      }
    />
  )
}

export function SystemToggle(props: SystemToggleProps) {
  return (
    <InputHost
      kind="toggle"
      common={props}
      config={{ value: props.value }}
      initial={{ width: 64, height: 44 }}
      change={props.onValueChange}
    />
  )
}

export function SystemColorWell(props: SystemColorWellProps) {
  return (
    <InputHost
      kind="color"
      common={props}
      config={{ value: props.value }}
      initial={{ width: 44, height: 44 }}
      change={props.onValueChange}
    />
  )
}
