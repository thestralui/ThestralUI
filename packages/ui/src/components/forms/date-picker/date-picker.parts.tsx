'use client'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { DatePickerBody } from './date-picker.drawn'
import { DateHost } from './date-picker.system'
import type { DatePickerProps } from './date-picker.types'

export function DatePicker(props: DatePickerProps) {
  return <DatePickerBody {...props} Host={useLook(props.native) ? DateHost : undefined} />
}
