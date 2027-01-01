import { fieldValue } from '../../../runtime/ports/input-controls'
import { html } from '../../../styling/html/html'
import { defaultSizing } from '../../../styling/resolveSizing'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { selectChevron, selectChevronInsets } from '../select/select-chevron'
import type { SystemPickerProps } from '../select/system-picker.types'

// The picker sizes to its widest option. Unlike a full-width Select, its
// intrinsic width needs a fixed gutter so the arrow cannot cover the label.
const insets = selectChevronInsets(
  `${Number(defaultSizing.sizes.md.paddingInline) * 4}px`
)

export function PhoneCountryPicker({
  label,
  testID,
  value,
  options,
  disabled,
  onValueChange,
}: SystemPickerProps & { system: boolean }) {
  const typography = useControlTypography()
  return (
    <html.select
      aria-label={label}
      data-testid={testID}
      dir="ltr"
      value={value}
      disabled={disabled}
      onChange={(event) => onValueChange(fieldValue(event))}
      style={{ ...typography.style, appearance: 'none' }}
      minHeight={44}
      maxWidth="100%"
      paddingBlock="2"
      borderWidth={1}
      borderRadius="md"
      borderColor="border-color disabled:border-color-disabled"
      backgroundColor="background hover:background-hover disabled:background/45"
      color="color disabled:placeholder-color"
      outlineStyle="focus-visible:solid"
      outlineColor="focus-visible:outline-color"
      outlineWidth="focus-visible:2px"
      outlineOffset="focus-visible:1px"
      cursor="pointer disabled:default"
      {...selectChevron}
      {...insets}
    >
      {options.map((option) => (
        <html.option key={option.value} value={option.value}>
          {option.label}
        </html.option>
      ))}
    </html.select>
  )
}
