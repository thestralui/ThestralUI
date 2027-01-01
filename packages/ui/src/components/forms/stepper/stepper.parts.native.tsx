'use client'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { isAndroid } from '../../../runtime/environment'
import { SystemStepper as AppleControl } from './system-stepper.ios'
import { SystemStepper as MaterialControl } from './system-stepper.native'
import { StepperBody } from './stepper.drawn'
import type { StepperProps } from './stepper.types'

export function Stepper(props: StepperProps) {
  const SystemStepper = isAndroid ? MaterialControl : AppleControl
  return (
    <StepperBody {...props} Host={useLook(props.native) ? SystemStepper : undefined} />
  )
}
