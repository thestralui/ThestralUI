import type { SystemColorWellProps } from './system-color-well.types'
import { InputHost } from '../input/input-controls.native'
export function SystemColorWell({ onValueChange, ...props }: SystemColorWellProps) {
  return (
    <InputHost
      {...props}
      kind="color"
      onChange={(v) => {
        if (!/^#[0-9a-f]{6}$/i.test(v)) return
        const next = v.toLowerCase()
        onValueChange(next)
        return next
      }}
    />
  )
}
