'use client'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { SystemStepper } from './system-stepper'
import { StepperBody } from './stepper.drawn'
import type { StepperProps } from './stepper.types'

export function Stepper(props: StepperProps) {
  return (
    <StepperBody {...props} Host={useLook(props.native) ? SystemStepper : undefined} />
  )
}
