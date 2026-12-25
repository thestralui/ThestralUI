import type { ReactNode } from 'react'
import type { SelectDirection } from './types'

export type NativeSelectPickerProps = {
  children: ReactNode
  selected: readonly string[]
  multiple: boolean
  onChoose: (choice: string) => void
  id?: string
  size?: string | boolean
  dir?: SelectDirection
}

// The web Select owns its own HTML trigger and list.
export function NativeSelectPicker(_props: NativeSelectPickerProps) {
  return null
}
