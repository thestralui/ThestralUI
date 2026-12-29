'use client'
import { html } from '../../../styling/html/html'
import { fieldValue } from '../../../runtime/ports/input-controls'
import { Frame, common } from '../input/input-controls'
import type { SystemColorWellProps } from './system-color-well.types'

export function SystemColorWell(props: SystemColorWellProps) {
  return (
    <Frame {...props}>
      <html.input
        {...common(props)}
        type="color"
        className="field"
        value={props.value}
        onChange={(e) => props.onValueChange(fieldValue(e))}
      />
    </Frame>
  )
}
