import { useControlTypography } from './useControlTypography'
import { useThemeScheme } from '@thestralui/core'
import { useReducer, useState } from 'react'
import type { NativeSyntheticEvent, StyleProp, ViewStyle } from 'react-native'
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
import * as Portable from './PortableInputControls'

import { MaterialInput } from './materialInputHost.native'

type Common = Pick<
  SystemPickerProps,
  'typographyRole' | 'label' | 'disabled' | 'testID' | 'style' | 'direction'
>
type Configuration = Common & {
  kind: 'picker' | 'segments' | 'date' | 'toggle' | 'color' | 'slider' | 'stepper'
  value: string
  options?: SystemPickerProps['options']
  mode?: SystemDatePickerProps['mode']
  presentation?: string
  min?: number
  max?: number
  step?: number
  showValue?: boolean
}
function InputHost({
  style,
  onChange,
  typographyRole,
  ...config
}: Configuration & { onChange: (value: string) => void; style?: StyleProp<ViewStyle> }) {
  const typography = useControlTypography(typographyRole)
  const title = useControlTypography('title')
  const dark = useThemeScheme() === 'dark'
  const [size, setSize] = useState<{ height: number; width?: number }>({ height: 48 })
  const compactMenu =
    config.kind === 'picker' && (config.presentation ?? 'menu') === 'menu'
  const width =
    config.kind === 'stepper'
      ? (size.width ?? (config.showValue === false ? 96 : 144))
      : compactMenu
        ? size.width
        : undefined
  const [revision, reconcile] = useReducer((n: number) => n + 1, 0)
  if (!MaterialInput) return null
  return (
    <MaterialInput
      testID={config.testID}
      configuration={{
        ...config,
        typography: typography.token,
        titleTypography: title.token,
        dark,
        revision,
      }}
      style={[
        {
          height: size.height,
          width,
          maxWidth: '100%',
          minWidth: config.kind === 'toggle' ? 56 : 48,
          alignSelf: 'stretch',
        },
        style,
      ]}
      onInputSize={({
        nativeEvent,
      }: NativeSyntheticEvent<{ height: number; width?: number }>) =>
        setSize({
          height: Math.max(48, Math.ceil(nativeEvent.height)),
          width: nativeEvent.width ? Math.ceil(nativeEvent.width) : undefined,
        })
      }
      onInputChange={({ nativeEvent }: NativeSyntheticEvent<{ value: string }>) => {
        // Reapply the controlled value even when the owner declines this edit.
        reconcile()
        if (!config.disabled) onChange(nativeEvent.value)
      }}
    />
  )
}

function ChoiceInput({
  kind,
  props,
}: {
  kind: 'picker' | 'segments'
  props: SystemPickerProps
}) {
  const { onValueChange, ...rest } = props
  return (
    <InputHost
      {...rest}
      kind={kind}
      onChange={(v) => {
        if (v !== props.value && props.options.some((o) => o.value === v))
          onValueChange(v)
      }}
    />
  )
}

export function SystemPicker(props: SystemPickerProps) {
  return MaterialInput ? (
    <ChoiceInput kind="picker" props={props} />
  ) : (
    <Portable.SystemPicker {...props} />
  )
}

export function SystemSegmentedControl(props: SystemSegmentedControlProps) {
  return MaterialInput ? (
    <ChoiceInput kind="segments" props={props} />
  ) : (
    <Portable.SystemSegmentedControl {...props} />
  )
}

function NumericInput({
  kind,
  props,
}: {
  kind: 'stepper' | 'slider'
  props: SystemSliderProps
}) {
  const { onValueChange, step, ...rest } = props
  const range = inputRange(
    props.value,
    props.min,
    props.max,
    step ?? (kind === 'stepper' ? 1 : undefined)
  )
  return (
    <InputHost
      {...rest}
      {...range}
      value={String(range.value)}
      kind={kind}
      onChange={(v) => {
        const raw = Number(v)
        if (!Number.isFinite(raw)) return
        const next = inputRange(raw, range.min, range.max, range.step).value
        if (next !== range.value) onValueChange(next)
      }}
    />
  )
}

export function SystemSlider(props: SystemSliderProps) {
  return MaterialInput ? (
    <NumericInput kind="slider" props={props} />
  ) : (
    <Portable.SystemSlider {...props} />
  )
}
export function SystemStepper(props: SystemStepperProps) {
  return MaterialInput ? (
    <NumericInput kind="stepper" props={props} />
  ) : (
    <Portable.SystemStepper {...props} />
  )
}
export function SystemToggle({ onValueChange, ...props }: SystemToggleProps) {
  return MaterialInput ? (
    <InputHost
      {...props}
      kind="toggle"
      value={String(props.value)}
      onChange={(v) => onValueChange(v === 'true')}
    />
  ) : (
    <Portable.SystemToggle {...props} onValueChange={onValueChange} />
  )
}
export function SystemColorWell({ onValueChange, ...props }: SystemColorWellProps) {
  return MaterialInput ? (
    <InputHost
      {...props}
      kind="color"
      onChange={(v) => {
        if (/^#[0-9a-f]{6}$/i.test(v)) onValueChange(v.toLowerCase())
      }}
    />
  ) : (
    <Portable.SystemColorWell {...props} onValueChange={onValueChange} />
  )
}
export function SystemDatePicker({
  onValueChange,
  minimumDate,
  maximumDate,
  ...props
}: SystemDatePickerProps) {
  if (!MaterialInput)
    return (
      <Portable.SystemDatePicker
        {...props}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        onValueChange={onValueChange}
      />
    )
  return (
    <InputHost
      {...props}
      kind="date"
      min={minimumDate?.getTime()}
      max={maximumDate?.getTime()}
      value={String(props.value.getTime())}
      onChange={(v) => {
        const raw = Number(v)
        if (Number.isFinite(raw)) onValueChange(new Date(raw))
      }}
    />
  )
}
