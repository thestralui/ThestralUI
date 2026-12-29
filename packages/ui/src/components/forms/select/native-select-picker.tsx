import type { ComponentType, ReactNode } from 'react'
import type { SelectItemRegistry } from './selection-controller'
import type { SelectDirection } from './select.types'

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

export function useRenderedSelectValue(_value: ReactNode) {}

export type VoiceOverTriggerProps = {
  registry: SelectItemRegistry
  selection: readonly string[]
}

export const VoiceOverTrigger: ComponentType<VoiceOverTriggerProps> | null = null
