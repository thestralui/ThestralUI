import {
  getNativeCapabilities,
  nativeControlFailure,
} from '../../../runtime/ports/control-mode'
import { copySelection as copy } from '../../../runtime/ports/device-clipboard'

export function copySelection(text: string) {
  const { modules, platform } = getNativeCapabilities()
  return copy(
    text,
    platform === 'ios' ? modules.ThestralAppearance : modules.ThestralMaterial,
    nativeControlFailure
  )
}
