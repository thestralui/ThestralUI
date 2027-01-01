import { SystemDatePicker } from './system-date-picker'
import type { SystemDatePickerProps } from './system-date-picker.types'

export function DateHost({
  missing: _missing,
  locale: _locale,
  ...host
}: SystemDatePickerProps & { missing: () => void; locale?: string }) {
  return <SystemDatePicker {...host} />
}
