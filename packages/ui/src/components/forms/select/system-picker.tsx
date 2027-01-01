'use client'
import { useSystemField } from '../input/use-system-field'
import { RadioOptions } from '../segmented-control/system-segmented-control'
import { fieldValue } from '../../../runtime/ports/input-controls'
import { controlElements as html, Frame } from '../input/input-controls'
import type { SystemPickerProps } from './system-picker.types'

export function SystemPicker(props: SystemPickerProps) {
  const field = useSystemField(props)
  if (props.presentation === 'inline') {
    return (
      <RadioOptions
        control={{
          ...props,
          disabled: field.disabled,
          onValueChange: field.onValueChange,
        }}
        group={field.group}
        inline
      />
    )
  }
  const list = props.presentation === 'wheel'
  return (
    <Frame {...props}>
      <html.select
        {...field.widget}
        disabled={field.disabled}
        className="field"
        value={props.value}
        {...{
          size: list ? Math.max(2, Math.min(props.options.length, 3)) : undefined,
        }}
        onChange={(e) => field.onValueChange(fieldValue(e))}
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
