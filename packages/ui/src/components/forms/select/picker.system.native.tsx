import { isAndroid } from '../../../runtime/environment'
import { SystemPicker as AppleControl } from './system-picker.ios'
import { SystemPicker as MaterialControl } from './system-picker.native'
import type { SystemPickerProps } from './system-picker.types'

export function PickerHost({
  placeholder: _placeholder,
  locale: _locale,
  ...host
}: SystemPickerProps & { placeholder?: string; locale?: string }) {
  const SystemPicker = isAndroid ? MaterialControl : AppleControl
  return <SystemPicker {...host} />
}
