import type { SystemStepperProps } from './system-stepper.types'
import { NumericInput } from '../input/input-controls.native'
export function SystemStepper(props: SystemStepperProps) {
  return <NumericInput kind="stepper" props={props} />
}
