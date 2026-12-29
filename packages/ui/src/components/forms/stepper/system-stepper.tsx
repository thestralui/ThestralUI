'use client'
import { html } from '../../../styling/html/html'
import { inputRange } from '../../../../../core/src/controls/range'
import { Frame, controlSymbol, useStepperLabels } from '../input/input-controls'
import type { SystemStepperProps } from './system-stepper.types'

export function SystemStepper(props: SystemStepperProps) {
  const labels = useStepperLabels(props.label)
  const range = inputRange(props.value, props.min, props.max, props.step ?? 1)
  function button(sign: number) {
    const next = inputRange(
      range.value + sign * (range.step ?? 1),
      range.min,
      range.max,
      range.step
    ).value
    return (
      <html.button
        type="button"
        disabled={props.disabled || range.value === next}
        aria-label={sign > 0 ? labels.increase : labels.decrease}
        onClick={() => props.onValueChange(next)}
      >
        {controlSymbol(sign > 0 ? 'plus' : 'minus')}
      </html.button>
    )
  }
  return (
    <Frame {...props}>
      <html.div
        className="stepper"
        role="group"
        aria-label={props.label}
        data-testid={props.testID}
      >
        {button(-1)}
        {props.showValue !== false && <html.span role="status">{range.value}</html.span>}
        {button(1)}
      </html.div>
    </Frame>
  )
}
