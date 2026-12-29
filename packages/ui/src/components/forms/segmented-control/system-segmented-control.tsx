'use client'
import { html } from '../../../styling/html/html'
import { useId } from 'react'
import { moveSegment } from '../../../runtime/ports/input-controls'
import { Frame } from '../input/input-controls'
import type { SystemSegmentedControlProps } from './system-segmented-control.types'

export function RadioOptions({
  control,
  inline = false,
}: {
  control: SystemSegmentedControlProps
  inline?: boolean
}) {
  const props = control
  const name = useId()
  return (
    <Frame {...props}>
      <html.div
        className={
          inline ? 'inline-options' : props.fullWidth ? 'segments full-width' : 'segments'
        }
        role="radiogroup"
        aria-label={props.label}
        data-testid={props.testID}
      >
        {props.options.map((option) => (
          <html.label key={option.value}>
            <html.input
              type="radio"
              name={name}
              value={option.value}
              checked={props.value === option.value}
              aria-checked={props.value === option.value}
              disabled={props.disabled}
              data-testid={option.testID}
              onChange={(event) => {
                if (!inline) moveSegment(event.currentTarget)
                props.onValueChange(option.value)
              }}
            />
            {option.label}
          </html.label>
        ))}
      </html.div>
    </Frame>
  )
}

export function SystemSegmentedControl(props: SystemSegmentedControlProps) {
  return <RadioOptions control={props} />
}
