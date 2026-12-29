import type { ControlProps } from '../input/input-control-types'
export type SystemDatePickerProps = ControlProps<Date> & {
  mode?: 'date' | 'time' | 'datetime'
  presentation?: 'compact' | 'inline' | 'wheels'
  minimumDate?: Date
  maximumDate?: Date
}
