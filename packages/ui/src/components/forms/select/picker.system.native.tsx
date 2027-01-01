import { SystemPicker } from './system-picker'
import type { SystemPickerProps } from './system-picker.types'

export function PickerHost({
  placeholder: _placeholder,
  locale: _locale,
  ...host
}: SystemPickerProps & { placeholder: string; locale?: string }) {
  return <SystemPicker {...host} />
}
