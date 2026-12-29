import type { ChoiceProps } from '../select/system-picker.types'
export type SystemSegmentedControlProps = ChoiceProps & {
  /** Use the system label and background colors for the selected UIKit segment. */
  iosSelectionStyle?: 'standard' | 'highContrast'
}
