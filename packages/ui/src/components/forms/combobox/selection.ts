import { useMemo } from 'react'
import { useValueField } from '../field/use-value-field'
import {
  normalizeSelectSelection,
  selectedValuesFromSelection,
  toggleSelectedValue,
  type SelectSelection,
} from '../select/select.model'
import { performHaptic } from '../../surfaces/glass/system-appearance'
import type { Edit } from '../../control.types'
import type { Selection } from './combobox.types'

export function sameSelection(a: SelectSelection, b: SelectSelection) {
  return (
    a === b ||
    (Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((v, i) => v === b[i]))
  )
}

export function useSelectionField<Target>(props: Edit & Selection, system: boolean) {
  const mode = props.multiple ? 'multiple' : 'single'
  const normalize = (value?: SelectSelection) => normalizeSelectSelection(mode, value)
  const controlled = useMemo(
    () =>
      props.value === undefined ? undefined : normalizeSelectSelection(mode, props.value),
    [mode, props.value]
  )
  const field = useValueField<SelectSelection, Target>(
    {
      ...props,
      defaultValue: normalize(props.defaultValue),
      value: controlled,
      onValueChange(next) {
        if (props.multiple) props.onValueChange?.(selectedValuesFromSelection(next))
        else if (typeof next === 'string') props.onValueChange?.(next)
      },
    },
    normalize(),
    {
      equals: sameSelection,
      onAccept() {
        if (!system) performHaptic('selection')
      },
    }
  )
  const values = useMemo(() => selectedValuesFromSelection(field.value), [field.value])
  return {
    ...field,
    values,
    mode,
    toggle(id: string) {
      field.setValue(toggleSelectedValue(mode, values, id))
    },
  } as const
}
