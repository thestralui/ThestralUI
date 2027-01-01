import { isAndroid } from '../../../runtime/environment'
import { SystemStepper as AppleControl } from './system-stepper.ios'
import { SystemStepper as MaterialControl } from './system-stepper.native'
import type { SystemStepperProps } from './system-stepper.types'

export function SystemStepper(props: SystemStepperProps) {
  const Host = isAndroid ? MaterialControl : AppleControl
  return <Host {...props} />
}
