import { useMemo } from 'react'
import { Adapt } from '../../../behaviors/layering/adapt/Adapt'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { nativeControlTarget } from '../../native-control-target'
import { Sheet } from '../../overlays/sheet/sheet.skin'
import { PickerHost } from '../select/picker.system.native'
import { Select } from '../select/select.skin'
import { countryOptions, type CountryPickerProps } from './country-options'

export function PhoneCountryPicker({
  system,
  locale,
  options: regions,
  ...props
}: CountryPickerProps) {
  const options = useMemo(() => {
    const names = getNativeCapabilities().modules.ThestralBehaviours?.regionNames?.(
      regions.map((item) => item.value),
      locale ?? null
    )
    return countryOptions(regions, names, locale)
  }, [regions, locale])
  if (system) return <PickerHost {...props} options={options} />
  const { label, testID, disabled, value, onValueChange } = props
  return (
    <Select
      native={false}
      value={value}
      onValueChange={onValueChange}
      renderValue={(code) => options.find((item) => item.value === code)?.shortLabel}
    >
      <Select.Trigger
        testID={testID}
        aria-label={label}
        disabled={disabled}
        direction="ltr"
        width="auto"
        minHeight={nativeControlTarget.minimum}
      >
        <Select.Value />
        <Select.Icon />
      </Select.Trigger>
      <Adapt platform="native" when>
        <Sheet modal native={false} snapPoints={[70]} dismissOnSnapToBottom>
          <Sheet.Overlay />
          <Sheet.Container>
            <Sheet.Background />
            <Sheet.ScrollView>
              <Adapt.Contents />
            </Sheet.ScrollView>
          </Sheet.Container>
        </Sheet>
      </Adapt>
      <Select.Content>
        <Select.Viewport>
          <Select.Group>
            <Select.Label>{label}</Select.Label>
            {options.map((option) => (
              <Select.Item
                key={option.value}
                value={option.value}
                textValue={option.label}
              >
                <Select.ItemText ellipsis={false} flexShrink={1}>
                  {option.label}
                </Select.ItemText>
                <Select.ItemIndicator />
              </Select.Item>
            ))}
          </Select.Group>
        </Select.Viewport>
      </Select.Content>
    </Select>
  )
}
