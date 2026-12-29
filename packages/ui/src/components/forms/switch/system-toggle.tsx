'use client'
import { html } from '../../../styling/html/html'
import { Frame, common } from '../input/input-controls'
import type { SystemToggleProps } from './system-toggle.types'

export function SystemToggle(props: SystemToggleProps) {
  return (
    <Frame {...props}>
      <html.label className="switch-target">
        <html.input
          {...common(props)}
          type="checkbox"
          role="switch"
          aria-checked={props.value}
          className="switch"
          checked={props.value}
          onChange={() => props.onValueChange(!props.value)}
        />
      </html.label>
    </Frame>
  )
}
