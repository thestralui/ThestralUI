'use client'
import { useSystemField } from '../input/use-system-field'
import { fieldValue } from '../../../runtime/ports/input-controls'
import { controlElements as html, Frame } from '../input/input-controls'
import type { SystemColorWellProps } from './system-color-well.types'

export function SystemColorWell(props: SystemColorWellProps) {
  const field = useSystemField(props)
  return (
    <Frame {...props}>
      <html.input
        {...field.widget}
        disabled={field.disabled}
        type="color"
        className="field"
        value={props.value}
        onChange={(e) => field.onValueChange(fieldValue(e))}
      />
    </Frame>
  )
}
