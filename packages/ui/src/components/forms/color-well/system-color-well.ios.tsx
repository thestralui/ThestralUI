import type { SystemColorWellProps } from './system-color-well.types'
import { InputHost } from '../segmented-control/system-segmented-control.ios'
export function SystemColorWell(props: SystemColorWellProps) {
  return (
    <InputHost
      kind="color"
      common={props}
      config={{ value: props.value }}
      initial={{ width: 44, height: 44 }}
      change={props.onValueChange}
    />
  )
}
