import type { SystemPickerProps } from '../select/system-picker.types'

export type CountryPickerProps = SystemPickerProps & { system: boolean; locale?: string }

export function countryOptions(
  options: CountryPickerProps['options'],
  names: readonly (string | undefined)[] | undefined,
  locale?: string
) {
  let collator: Intl.Collator | undefined
  if (typeof Intl !== 'undefined' && Intl.Collator) {
    try {
      collator = new Intl.Collator(locale)
    } catch {
      // Fall back to the runtime's default ordering for unsupported tags.
    }
  }
  return options
    .map(({ value, label: shortLabel }, index) => {
      const name = names?.[index] || value
      // The short form is the region followed by its international prefix.
      // Keep the plus on the left of the digits after a right-to-left name.
      const prefix = shortLabel.slice(value.length + 1)
      const code = /[\u0590-\u08ff]/.test(name) ? '\u2066' + prefix + '\u2069' : prefix
      return { value, label: name + ' ' + code, shortLabel }
    })
    .sort((a, b) => collator?.compare(a.label, b.label) ?? a.label.localeCompare(b.label))
}
