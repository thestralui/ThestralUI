import { Label, RadioGroup, XStack, YStack } from 'thestralui'

export const summary = 'Pick one delivery method from two labeled choices.'
export const variants =
  'Set orientation to match the visual layout. Use value and onValueChange to manage the selection yourself.'
export const accessibility =
  'Name the group and associate each label with its radio. The arrow keys move between available choices.'

export default function Example() {
  return (
    <RadioGroup defaultValue="pickup" aria-label="Delivery method" orientation="vertical">
      <YStack gap="2">
        {['Pickup', 'Courier'].map((label) => (
          <XStack key={label} items="center" gap="2">
            <RadioGroup.Item value={label.toLowerCase()} id={`delivery-${label}`}>
              <RadioGroup.Indicator />
            </RadioGroup.Item>
            <Label htmlFor={`delivery-${label}`}>{label}</Label>
          </XStack>
        ))}
      </YStack>
    </RadioGroup>
  )
}
