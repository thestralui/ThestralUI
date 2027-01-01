'use client'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { StepperHost } from './stepper.system'
import { StepperBody } from './stepper.drawn'
import type { StepperProps } from './stepper.types'

export function Stepper(props: StepperProps) {
  return <StepperBody {...props} Host={useLook(props.native) ? StepperHost : undefined} />
}
