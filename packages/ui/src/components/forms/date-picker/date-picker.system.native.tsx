import { editNativeDate } from './date-picker.model'
import { isAndroid } from '../../../runtime/environment'
import { SystemDatePicker as AppleControl } from './system-date-picker.ios'
import { SystemDatePicker as MaterialControl } from './system-date-picker.native'
import type { SystemDatePickerProps } from './system-date-picker.types'

export function DateHost({
  missing,
  locale: _locale,
  onValueChange,
  ...host
}: SystemDatePickerProps & { missing: () => void; locale?: string }) {
  const SystemDatePicker = isAndroid ? MaterialControl : AppleControl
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
