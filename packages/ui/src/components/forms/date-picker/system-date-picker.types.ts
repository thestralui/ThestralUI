import type { ControlProps, SystemFieldProps } from '../input/input-control-types'
export type SystemDatePickerProps = ControlProps<Date> &
  SystemFieldProps & {
    mode?: 'date' | 'time' | 'datetime'
    presentation?: 'compact' | 'inline' | 'wheels'
    minimumDate?: Date
    maximumDate?: Date
  }
