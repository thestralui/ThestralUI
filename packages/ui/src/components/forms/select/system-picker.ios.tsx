import type { SystemPickerProps } from './system-picker.types'
import { InputHost } from '../segmented-control/system-segmented-control.ios'
export function SystemPicker(props: SystemPickerProps) {
  const kind = props.presentation ?? 'menu'
  const height =
    kind === 'wheel' ? 216 : kind === 'inline' ? 48 * props.options.length : 44
  return (
    <InputHost
      // A presented menu can outlive the field whose choices it displays.
      key={JSON.stringify([kind, props.testID, kind === 'menu' && props.label])}
      kind={kind}
      common={props}
      config={{
        value: props.value,
        options: props.options,
        inlineIndicator: props.inlineIndicator,
      }}
      initial={{ width: 160, height }}
      stretch={kind !== 'menu'}
      change={props.onValueChange}
    />
  )
}
