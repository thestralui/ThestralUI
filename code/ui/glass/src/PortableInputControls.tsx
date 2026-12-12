import { ControlSymbol } from '@thestralui/helpers-thestralui/ControlSymbol'
import { formatControlMessage } from './formatControlMessage'
import { useControlTypography } from './useControlTypography'
import { Text, View, useMessages, useThemeScheme } from '@thestralui/core'
import { Input } from '@thestralui/input'
import { Slider } from '@thestralui/slider'
import { Switch } from '@thestralui/switch'
import { useState } from 'react'
import { StyleSheet } from 'react-native'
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

function useColors() {
  const dark = useThemeScheme() === 'dark'
  return dark
    ? { surface: '#26242c', ink: '#e9e3ef', accent: '#d0bcff', selected: '#493c60' }
    : { surface: '#f3edf7', ink: '#1d1b20', accent: '#675080', selected: '#ebdef9' }
}

export function SystemPicker(props: SystemPickerProps) {
  const typography = useControlTypography(props.typographyRole)
  const colors = useColors()
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.label}
      role="radiogroup"
      style={StyleSheet.flatten([
        { flexDirection: 'row', flexWrap: 'wrap', direction: props.direction },
        props.style,
      ])}
    >
      {props.options.map((choice) => {
        const selected = choice.value === props.value
        return (
          <View
            key={choice.value}
            testID={choice.testID}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled: props.disabled }}
            disabled={props.disabled}
            onPress={() => props.onValueChange(choice.value)}
            paddingHorizontal="3"
            style={{
              minHeight: 48,
              justifyContent: 'center',
              backgroundColor: selected ? colors.selected : colors.surface,
            }}
          >
            <Text {...typography.text} color={colors.ink}>
              {choice.label}
            </Text>
          </View>
        )
      })}
    </View>
  )
}

export function SystemSegmentedControl(props: SystemSegmentedControlProps) {
  return <SystemPicker {...props} />
}

export function SystemToggle(props: SystemToggleProps) {
  return (
    <Switch
      aria-label={props.label}
      native
      nativeProps={{
        accessibilityLabel: props.label,
        testID: props.testID,
        style: props.style,
      }}
      disabled={props.disabled}
      checked={props.value}
      onCheckedChange={props.onValueChange}
    />
  )
}

export function SystemStepper(props: SystemStepperProps) {
  const messages = useMessages()
  const typography = useControlTypography(props.typographyRole)
  const colors = useColors()
  const range = inputRange(props.value, props.min, props.max, props.step ?? 1)
  const increment = range.step ?? 1
  return (
    <View
      testID={props.testID}
      style={StyleSheet.flatten([
        { flexDirection: 'row', direction: props.direction, alignItems: 'center' },
        props.style,
      ])}
    >
      {[-1, 0, 1].map((delta) => {
        if (delta === 0)
          return props.showValue === false ? null : (
            <Text
              key={delta}
              {...typography.text}
              color={colors.ink}
              paddingHorizontal="2"
            >
              {range.value}
            </Text>
          )
        const next = inputRange(
          range.value + delta * increment,
          range.min,
          range.max,
          increment
        ).value
        const actionLabel = formatControlMessage(
          messages[delta < 0 ? 'stepper.decreaseNative' : 'stepper.increaseNative'],
          { label: props.label }
        )
        return (
          <View
            key={delta}
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            disabled={props.disabled || next === range.value}
            onPress={() => props.onValueChange(next)}
            style={{
              minWidth: 48,
              minHeight: 48,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.surface,
            }}
          >
            <ControlSymbol name={delta < 0 ? 'minus' : 'plus'} color={colors.ink} />
          </View>
        )
      })}
    </View>
  )
}

export function SystemSlider(props: SystemSliderProps) {
  const colors = useColors()
  const range = inputRange(props.value, props.min, props.max, props.step)
  return (
    <Slider
      min={range.min}
      max={range.max}
      step={range.step ?? ((range.max - range.min) / 1000 || 1)}
      value={[range.value]}
      onValueChange={([v]) => props.onValueChange(v)}
      disabled={props.disabled || range.min === range.max}
      dir={props.direction}
      testID={props.testID}
      minHeight={48}
      style={StyleSheet.flatten(props.style)}
    >
      <Slider.Track height={6} borderRadius="1" backgroundColor={colors.surface}>
        <Slider.TrackActive backgroundColor={colors.accent} />
      </Slider.Track>
      <Slider.Thumb
        index={0}
        width={14}
        height={18}
        borderRadius="3"
        backgroundColor={colors.accent}
        aria-label={props.label}
      />
    </Slider>
  )
}

function EditableValue({
  value,
  commit,
  ...props
}: Pick<
  SystemColorWellProps,
  'label' | 'disabled' | 'testID' | 'style' | 'typographyRole'
> & {
  value: string
  commit: (value: string) => void
}) {
  const colors = useColors()
  const typography = useControlTypography(props.typographyRole)
  const [draft, setDraft] = useState<string | undefined>(undefined)
  return (
    <Input
      {...typography.text}
      aria-label={props.label}
      testID={props.testID}
      disabled={props.disabled}
      value={draft ?? value}
      onChange={(event) => setDraft(event.target.value)}
      onEndEditing={({ nativeEvent }) => {
        commit(nativeEvent.text)
        setDraft(undefined)
      }}
      autoCapitalize="none"
      autoCorrect={false}
      style={StyleSheet.flatten([
        {
          ...typography.text.style,
          minHeight: 48,
          paddingHorizontal: 12,
          color: colors.ink,
          backgroundColor: colors.surface,
        },
        props.style,
      ])}
    />
  )
}

export function SystemColorWell(props: SystemColorWellProps) {
  return (
    <EditableValue
      {...props}
      value={props.value}
      commit={(value) => {
        if (/^#[0-9a-f]{6}$/i.test(value)) props.onValueChange(value.toLowerCase())
      }}
    />
  )
}

export function SystemDatePicker(props: SystemDatePickerProps) {
  const date = props.value
  const pad = (n: number) => String(n).padStart(2, '0')
  const localDate = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join('-')
  const time = pad(date.getHours()) + ':' + pad(date.getMinutes())
  const mode = props.mode ?? 'date'
  return (
    <EditableValue
      {...props}
      value={
        mode === 'date' ? localDate : mode === 'time' ? time : localDate + ' ' + time
      }
      commit={(s) => {
        const next = new Date(
          mode === 'time'
            ? localDate + 'T' + s
            : mode === 'date'
              ? s + 'T' + time
              : s.replace(' ', 'T')
        )
        if (
          Number.isFinite(next.getTime()) &&
          (!props.minimumDate || next >= props.minimumDate) &&
          (!props.maximumDate || next <= props.maximumDate)
        )
          props.onValueChange(next)
      }}
    />
  )
}
