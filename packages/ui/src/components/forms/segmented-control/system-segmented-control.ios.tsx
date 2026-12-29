import { SystemTabs } from '../../../styling/systemComponents'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { nativeControlView } from '../../../styling/ports/native-controls'
import { useDirection } from '../../../hooks/use-direction'
import { useId, useLayoutEffect, useReducer, useRef, useState } from 'react'
import {
  I18nManager,
  StyleSheet,
  type NativeSyntheticEvent,
  type ViewStyle,
} from '../../../styling/ports/native-host'
import type {
  SystemPickerProps,
  SystemSegmentedControlProps,
} from '../input/input-control-types'
import { nativeGlassLayout } from '../../../hooks/native-appearance'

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

export function InputHost<T extends Value>({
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
