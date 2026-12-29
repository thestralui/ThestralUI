import type { ComponentRef } from 'react'

type TextField = ComponentRef<'input'> | ComponentRef<'textarea'>

export let isTextArea: (host: TextField) => boolean

export let observeSelection: (
  node: TextField,
  onSelectionChange: (event: {
    nativeEvent: {
      selection: {
        start: number
        end: number
      }
    }
  }) => void
) => () => void

export let applySelection: (
  node: TextField | null,
  start: number | undefined,
  end: number | undefined
) => void

export function bindTextSelection(host: {
  isTextArea: typeof isTextArea
  observeSelection: typeof observeSelection
  applySelection: typeof applySelection
}) {
  ;({ isTextArea, observeSelection, applySelection } = host)
}
