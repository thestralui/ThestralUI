'use client'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { ColorPickerBody } from './color-picker.drawn'
import { isAndroid } from '../../../runtime/environment'
import { SystemColorWell as AppleControl } from './system-color-well.ios'
import { SystemColorWell as MaterialControl } from './system-color-well.native'
import type { ColorPickerProps } from './color-picker.types'

export function ColorPicker(props: ColorPickerProps) {
  const SystemColorWell = isAndroid ? MaterialControl : AppleControl
  return (
    <ColorPickerBody
      {...props}
      Host={useLook(props.native) ? SystemColorWell : undefined}
    />
  )
}
