import { editNativeDate } from './date-picker.model'
import { SystemDatePicker } from './system-date-picker'
import type { SystemDatePickerProps } from './system-date-picker.types'

export function DateHost({
  missing,
  locale: _locale,
  onValueChange,
  ...host
}: SystemDatePickerProps & { missing: () => void; locale?: string }) {
  return (
    <SystemDatePicker
      {...host}
      onValueChange={(picked) => {
        const next = editNativeDate(host.value, picked, host.mode ?? 'date', host)
        if (next) onValueChange(next)
        else missing()
      }}
    />
  )
}
