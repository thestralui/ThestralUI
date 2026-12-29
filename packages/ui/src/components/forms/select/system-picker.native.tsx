import type { SystemPickerProps } from './system-picker.types'
import { ChoiceInput } from '../input/input-controls.native'
export function SystemPicker(props: SystemPickerProps) {
  return <ChoiceInput kind="picker" props={props} />
}
