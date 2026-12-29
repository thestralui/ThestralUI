import type { ComponentRef, MouseEvent } from 'react'

export let observeSelectPointer: (
  trackOpening: (event: MouseEvent['nativeEvent']) => void,
  mouseUp: (event: MouseEvent['nativeEvent']) => void
) => () => void

export let isEditableComboBox: (host: unknown) => boolean | undefined

export let hasSelectFocus: (
  host: NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>>
) => boolean

export let focusSelectOption: (host: ComponentRef<'span'>) => void

export let triggerContains: (trigger: unknown, target: unknown) => boolean

export let restoreTriggerFocus: (trigger: unknown) => void

export let selectLabelledBy: (
  reference: unknown,
  id: string | undefined
) => string | undefined

export let focusActiveOption: (
  viewport: ComponentRef<'span'> | null,
  fallback: ComponentRef<'span'> | null | undefined
) => void

export function bindSelectEvents(host: {
  observeSelectPointer: typeof observeSelectPointer
  isEditableComboBox: typeof isEditableComboBox
  hasSelectFocus: typeof hasSelectFocus
  focusSelectOption: typeof focusSelectOption
  triggerContains: typeof triggerContains
  restoreTriggerFocus: typeof restoreTriggerFocus
  selectLabelledBy: typeof selectLabelledBy
  focusActiveOption: typeof focusActiveOption
}) {
  ;({
    observeSelectPointer,
    isEditableComboBox,
    hasSelectFocus,
    focusSelectOption,
    triggerContains,
    restoreTriggerFocus,
    selectLabelledBy,
    focusActiveOption,
  } = host)
}
