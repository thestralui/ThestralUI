export type SelectMode = 'single' | 'multiple'
export type SelectSelection = string | string[]

export function normalizeSelectSelection(
  mode: SelectMode,
  value: SelectSelection | undefined
): SelectSelection {
  if (mode === 'single') {
    return typeof value === 'string' ? value : ''
  }
  return Array.isArray(value) ? [...new Set(value)] : []
}

export function selectedValuesFromSelection(value: SelectSelection): string[] {
  return Array.isArray(value) ? value : value ? [value] : []
}

export function toggleSelectedValue(
  mode: SelectMode,
  values: string[],
  itemValue: string
): SelectSelection {
  if (mode === 'single') return itemValue
  return values.includes(itemValue)
    ? values.filter((value) => value !== itemValue)
    : [...values, itemValue]
}
