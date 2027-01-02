import { Adapt } from '../../../behaviors/layering/adapt/Adapt'
import { nativeControlTarget } from '../../native-control-target'
import { Sheet } from '../../overlays/sheet/sheet.skin'
import { PickerHost } from '../select/picker.system.native'
import { Select } from '../select/select.skin'
import type { SystemPickerProps } from '../select/system-picker.types'

export function PhoneCountryPicker({
  system,
  ...props
}: SystemPickerProps & { system: boolean }) {
  if (system) return <PickerHost {...props} />
  const { label, testID, disabled, value, onValueChange, options } = props
  return (
    <Select
      native={false}
      value={value}
      onValueChange={onValueChange}
      renderValue={(code) => options.find((item) => item.value === code)?.label}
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
              <Select.Item key={option.value} value={option.value}>
                <Select.ItemText>{option.label}</Select.ItemText>
                <Select.ItemIndicator />
              </Select.Item>
            ))}
          </Select.Group>
        </Select.Viewport>
      </Select.Content>
    </Select>
  )
}
