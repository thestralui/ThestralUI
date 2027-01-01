import { SystemPicker } from '../select/system-picker'
import type { SystemPickerProps } from '../select/system-picker.types'

export function PhoneCountryPicker({
  system: _system,
  ...props
}: SystemPickerProps & { system: boolean }) {
  return <SystemPicker {...props} />
}
