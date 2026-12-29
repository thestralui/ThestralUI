import type { ComponentRef } from 'react'

type TextField = ComponentRef<'input'> | ComponentRef<'textarea'>
export function isTextArea(host: TextField): boolean
export function observeSelection(
  node: TextField,
  onSelectionChange: (event: {
    nativeEvent: {
      selection: {
        start: number
        end: number
      }
    }
  }) => void
): () => void
export function applySelection(
  node: TextField | null,
  start: number | undefined,
  end: number | undefined
): void
