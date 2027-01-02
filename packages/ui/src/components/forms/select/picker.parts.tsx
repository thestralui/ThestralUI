'use client'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { PickerBody } from './picker.drawn'
import { PickerHost } from './picker.system'
import type { PickerProps } from './picker.types'
export function Picker(props: PickerProps) {
  return <PickerBody {...props} Host={useLook(props.native) ? PickerHost : undefined} />
}
