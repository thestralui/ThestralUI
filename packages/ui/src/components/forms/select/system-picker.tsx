'use client'
import { html } from '../../../styling/html/html'
import { RadioOptions } from '../segmented-control/system-segmented-control'
import { fieldValue } from '../../../runtime/ports/input-controls'
import { Frame, common } from '../input/input-controls'
import type { SystemPickerProps } from './system-picker.types'

export function SystemPicker(props: SystemPickerProps) {
  if (props.presentation === 'inline') return <RadioOptions control={props} inline />
  const list = props.presentation === 'wheel'
  return (
    <Frame {...props}>
      <html.select
        {...common(props)}
        className="field"
        value={props.value}
        {...{
          size: list ? Math.max(2, Math.min(props.options.length, 3)) : undefined,
        }}
        onChange={(e) => props.onValueChange(fieldValue(e))}
      >
        {props.options.map((option) => (
          <html.option
            key={option.value}
            value={option.value}
            data-testid={option.testID}
          >
            {option.label}
          </html.option>
        ))}
      </html.select>
    </Frame>
  )
}
