import { isAndroid } from '../../../runtime/environment'
import { SystemStepper as AppleControl } from './system-stepper.ios'
import { SystemStepper as MaterialControl } from './system-stepper.native'
import type { SystemStepperProps } from './system-stepper.types'

export function StepperHost(props: SystemStepperProps) {
  const Control = isAndroid ? MaterialControl : AppleControl
  return <Control {...props} />
}
