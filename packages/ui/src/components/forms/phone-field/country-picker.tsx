import { useMemo } from 'react'
import { fieldValue, pageLanguage } from '../../../runtime/ports/input-controls'
import { html } from '../../../styling/html/html'
import { defaultSizing } from '../../../styling/resolveSizing'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { selectChevron, selectChevronInsets } from '../select/select-chevron'
import { countryOptions, type CountryPickerProps } from './country-options'

const insets = selectChevronInsets(
  `${Number(defaultSizing.sizes.md.paddingInline) * 4}px`
)

function regionNames(regions: CountryPickerProps['options'], locale?: string) {
  if (typeof Intl === 'undefined' || !Intl.DisplayNames) return
  try {
    const names = new Intl.DisplayNames(locale, { type: 'region', fallback: 'none' })
    return regions.map(({ value }) => names.of(value))
  } catch {
    // Embedded browsers may implement only some display name types.
  }
}

export function PhoneCountryPicker({
  label,
  testID,
  value,
  options: regions,
  locale = pageLanguage?.(),
  disabled,
  onValueChange,
}: CountryPickerProps) {
  const typography = useControlTypography()
  const options = useMemo(
    () => countryOptions(regions, regionNames(regions, locale), locale),
    [regions, locale]
  )
  // The country name stays in the real select for typeahead and screen readers.
  // Only the short value participates in the layout next to the number.
  return (
    <html.div
      dir="ltr"
      position="relative"
      display="flex"
      alignItems="center"
      minHeight={44}
      maxWidth="100%"
      paddingBlock="2"
      borderWidth={1}
      borderRadius="md"
      borderColor={disabled ? 'border-color-disabled' : 'border-color'}
      backgroundColor={disabled ? 'background/45' : 'background hover:background-hover'}
      color={disabled ? 'placeholder-color' : 'color'}
      outlineStyle="focus-within:solid"
      outlineColor="focus-within:outline-color"
      outlineWidth="focus-within:2px"
      outlineOffset="focus-within:1px"
      {...selectChevron}
      {...insets}
    >
      <html.span aria-hidden style={typography.style} whiteSpace="nowrap">
        {options.find((item) => item.value === value)?.shortLabel}
      </html.span>
      <html.select
        aria-label={label}
        data-testid={testID}
        value={value}
        disabled={disabled}
        onChange={(event) => onValueChange(fieldValue(event))}
        style={{ ...typography.style, appearance: 'none' }}
        position="absolute"
        inset={0}
        width="100%"
        height="100%"
        opacity={0}
        cursor="pointer disabled:default"
      >
        {options.map((option) => (
          <html.option key={option.value} value={option.value} dir="auto">
            {option.label}
          </html.option>
        ))}
      </html.select>
    </html.div>
  )
}
