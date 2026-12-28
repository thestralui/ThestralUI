import { Check } from '@thestralui/local-icons'
import { Checkbox, Label, Theme, XStack, YStack } from 'thestralui'

const flags = [
  {
    id: 'flag-record',
    label: 'Flag record',
    size: 'sm',
    checked: false,
    disabled: false,
  },
  { id: 'flag-reviewed', label: 'Reviewed', size: 'md', checked: true, disabled: false },
  { id: 'flag-locked', label: 'Locked', size: 'lg', checked: false, disabled: true },
] as const

export function CheckboxFixture() {
  return (
    <YStack gap="2">
      {flags.map(({ id, label, size, checked, disabled }) => (
        <Theme key={id} name={disabled ? 'gray' : undefined}>
          <XStack items="center" gap="3">
            <Checkbox
              id={id}
              aria-label={label}
              size={size}
              defaultChecked={checked}
              disabled={disabled}
            >
              <Checkbox.Indicator>
                <Check />
              </Checkbox.Indicator>
            </Checkbox>
            <Label htmlFor={id} color={disabled ? 'placeholder-color' : 'color'}>
              {label}
            </Label>
          </XStack>
        </Theme>
      ))}
    </YStack>
  )
}
