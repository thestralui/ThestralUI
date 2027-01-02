import { isAndroid } from '../../../runtime/environment'
import { SystemColorWell as AppleControl } from './system-color-well.ios'
import { SystemColorWell as MaterialControl } from './system-color-well.native'
import type { SystemColorWellProps } from './system-color-well.types'

export function ColorPickerHost(props: SystemColorWellProps) {
  const Control = isAndroid ? MaterialControl : AppleControl
  return <Control {...props} />
}
