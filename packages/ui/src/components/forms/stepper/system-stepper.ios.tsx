import type { SystemStepperProps } from './system-stepper.types'
import { InputHost } from '../segmented-control/system-segmented-control.ios'
import { inputRange } from '../../../../../core/src/controls/range'
export function SystemStepper(props: SystemStepperProps) {
  const range = inputRange(props.value, props.min, props.max, props.step ?? 1)
  return (
    <InputHost
      kind="stepper"
      common={props}
      config={{ ...range, showValue: props.showValue === true }}
      initial={{ width: props.showValue ? 132 : 100, height: 44 }}
      change={(value) =>
        props.onValueChange(inputRange(value, range.min, range.max, range.step).value)
      }
    />
  )
}
