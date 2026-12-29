import { getNativeCapabilities, nativeControlFailure } from '@thestralui/constants'
import { copySelection as copy } from './nativeClipboard'

export function copySelection(text: string) {
  const { modules, platform } = getNativeCapabilities()
  return copy(
    text,
    platform === 'ios' ? modules.ThestralAppearance : modules.ThestralMaterial,
    nativeControlFailure
  )
}
