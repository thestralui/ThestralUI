import { useControlTypography } from './useControlTypography'
import { useThemeScheme } from '@thestralui/core'
import { useDirection } from '@thestralui/use-direction'
import { useReducer, useState } from 'react'
import {
  I18nManager,
  StyleSheet,
  type NativeSyntheticEvent,
  type ViewStyle,
} from 'react-native'
import * as Portable from './PortableInputControls'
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
import { nativeGlassLayout, useSystemAccent } from './nativeAppearance'
import { loadGlassModules } from './nativeModules'

const { NativeInput } = loadGlassModules()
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
  kind: string
  common: Common
  config: {
    value: T
    options?: SystemPickerProps['options']
    min?: number
    max?: number
  } & Record<string, unknown>
  change: (value: T) => void
  initial: Size
  stretch?: boolean
}) {
  const scheme = useThemeScheme()
  const typography = useControlTypography(common.typographyRole)
  const accent = useSystemAccent()
  const direction = useDirection(common.direction, I18nManager.isRTL ? 'rtl' : 'ltr')
  const [size, setSize] = useState(initial)
  // Reconcile the native edit even when the owner rejects it or snaps it to the previous value.
  const [revision, reconcile] = useReducer((n: number) => n + 1, 0)
  if (!NativeInput) return null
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
      controlAccent={accent}
      configuration={{
        ...config,
        typography: typography.token,
        kind,
        label: common.label,
        disabled,
        testID: common.testID,
        direction,
        scheme,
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
      onInputChange={({ nativeEvent }: NativeSyntheticEvent<{ value: T }>) => {
        if (
          !disabled &&
          (!config.options ||
            config.options.some((item) => item.value === nativeEvent.value))
        ) {
          change(nativeEvent.value)
        }
        reconcile()
      }}
    />
  )
}

export function SystemPicker(props: SystemPickerProps) {
  if (!NativeInput) return <Portable.SystemPicker {...props} />
  const kind = props.presentation ?? 'menu'
  const height =
    kind === 'wheel' ? 216 : kind === 'inline' ? 48 * props.options.length : 44
  return (
    <InputHost
      key={kind}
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
  if (!NativeInput) return <Portable.SystemSegmentedControl {...props} />
  return (
    <InputHost
      kind="segments"
      common={props}
      config={{
        value: props.value,
        options: props.options,
        fullWidth: props.fullWidth,
        iosSelectionStyle: props.iosSelectionStyle,
      }}
      initial={{ width: 180, height: 44 }}
      stretch
      change={props.onValueChange}
    />
  )
}

export function SystemDatePicker(props: SystemDatePickerProps) {
  if (!NativeInput) return <Portable.SystemDatePicker {...props} />
  const { presentation = 'compact', mode = 'date' } = props
  const min = props.minimumDate?.getTime(),
    max = props.maximumDate?.getTime()
  const bounded = Math.min(
    Number.isFinite(max) ? max! : Infinity,
    Math.max(Number.isFinite(min) ? min! : -Infinity, props.value.getTime())
  )
  return (
    <InputHost
      key={presentation}
      kind="date"
      common={props}
      config={{ value: bounded, minimumDate: min, maximumDate: max, presentation, mode }}
      change={(ms: number) => props.onValueChange(new Date(ms))}
      initial={{
        width: 180,
        height: presentation === 'wheels' ? 216 : presentation === 'inline' ? 350 : 44,
      }}
      stretch={presentation !== 'compact'}
    />
  )
}

export function SystemSlider(props: SystemSliderProps) {
  if (!NativeInput) return <Portable.SystemSlider {...props} />
  const range = inputRange(props.value, props.min, props.max, props.step)
  return (
    <InputHost
      kind="slider"
      common={props}
      config={range}
      stretch
      initial={{ width: 180, height: 44 }}
      change={(value) =>
        props.onValueChange(inputRange(value, range.min, range.max, range.step).value)
      }
    />
  )
}

export function SystemStepper(props: SystemStepperProps) {
  if (!NativeInput) return <Portable.SystemStepper {...props} />
  const range = inputRange(props.value, props.min, props.max, props.step ?? 1)
  return (
    <InputHost
      kind="stepper"
      common={props}
      config={{ ...range, showValue: props.showValue !== false }}
      initial={{ width: props.showValue === false ? 100 : 132, height: 44 }}
      change={(value) =>
        props.onValueChange(inputRange(value, range.min, range.max, range.step).value)
      }
    />
  )
}

export function SystemToggle(props: SystemToggleProps) {
  if (!NativeInput) return <Portable.SystemToggle {...props} />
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
  if (!NativeInput) return <Portable.SystemColorWell {...props} />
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
