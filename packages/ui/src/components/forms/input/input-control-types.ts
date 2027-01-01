import type { TypographyRole } from '../../../styling/typography/typographyTokens'
import type { StyleProp, ViewStyle } from '../../../styling/ports/native-host'

/** Web associations for a standalone editor or a control inside Field. */
export type SystemFieldProps = Pick<
  React.ComponentProps<'input'>,
  'id' | 'aria-invalid' | 'aria-labelledby' | 'aria-describedby'
>

export type ControlProps<Value> = {
  typographyRole?: TypographyRole
  label: string
  value: Value
  onValueChange: (value: Value) => void
  disabled?: boolean
  direction?: 'ltr' | 'rtl'
  testID?: string
  style?: StyleProp<ViewStyle>
}

export type NumericControlProps = ControlProps<number> & {
  min?: number
  max?: number
  step?: number
}
export type SystemTextFieldProps = Omit<
  ControlProps<string>,
  'typographyRole' | 'direction'
> & {
  /** Dismiss the keyboard without changing the controlled value. */
  ref?: React.Ref<{ blur(): void }>
  /** Use the system search appearance on iOS. */
  type?: 'search'
  placeholder?: string
  secureTextEntry?: boolean
  autoFocus?: boolean
  caretHidden?: boolean
  autoCorrect?: boolean
}
export type { SystemPickerOption, SystemPickerProps } from '../select/system-picker.types'
export type { SystemSegmentedControlProps } from '../segmented-control/system-segmented-control.types'
export type { SystemDatePickerProps } from '../date-picker/system-date-picker.types'
export type { SystemSliderProps } from '../slider/system-slider.types'
export type { SystemStepperProps } from '../stepper/system-stepper.types'
export type { SystemToggleProps } from '../switch/system-toggle.types'
export type { SystemColorWellProps } from '../color-well/system-color-well.types'
