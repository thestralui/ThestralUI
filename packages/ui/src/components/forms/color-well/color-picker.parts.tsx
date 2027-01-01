'use client'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { ColorPickerBody } from './color-picker.drawn'
import { SystemColorWell } from './index'
import type { ColorPickerProps } from './color-picker.types'

export function ColorPicker(props: ColorPickerProps) {
  return (
    <ColorPickerBody
      {...props}
      Host={useLook(props.native) ? SystemColorWell : undefined}
    />
  )
}
