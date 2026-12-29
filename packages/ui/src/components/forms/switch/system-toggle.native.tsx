import type { SystemToggleProps } from './system-toggle.types'
import { InputHost } from '../input/input-controls.native'
export function SystemToggle({ onValueChange, ...props }: SystemToggleProps) {
  return (
    <InputHost
      {...props}
      kind="toggle"
      value={String(props.value)}
      onChange={(v) => {
        onValueChange(v === 'true')
        return v
      }}
    />
  )
}
