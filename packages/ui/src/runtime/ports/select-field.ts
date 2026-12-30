import type { ComponentRef } from 'react'

export let selectField: (host: unknown) => ComponentRef<'select'> | null

export let restoreSelection: (
  field: ComponentRef<'select'>,
  selected: readonly string[]
) => boolean

export let selectedLabel: (field: ComponentRef<'select'>) => string | undefined

export let observeSelectedText: (host: unknown) => (() => void) | undefined

export let selectValue: (
  field: ComponentRef<'select'>,
  multiple: boolean | undefined
) => string | string[]

export function bindSelectField(host: {
  selectField: typeof selectField
  restoreSelection: typeof restoreSelection
  selectedLabel: typeof selectedLabel
  observeSelectedText: typeof observeSelectedText
  selectValue: typeof selectValue
}) {
  ;({ selectField, restoreSelection, selectedLabel, observeSelectedText, selectValue } =
    host)
}
