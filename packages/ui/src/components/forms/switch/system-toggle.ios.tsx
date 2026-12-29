import type { SystemToggleProps } from './system-toggle.types'
import { InputHost } from '../segmented-control/system-segmented-control.ios'
export function SystemToggle(props: SystemToggleProps) {
  return (
    <InputHost
      kind="toggle"
      common={props}
      config={{ value: props.value }}
      initial={{ width: 64, height: 44 }}
      change={props.onValueChange}
    />
  )
}
