import { Label, RadioGroup, XStack, YStack } from 'thestralui'
import { RadioGroup as RadioBehavior } from 'thestralui/unstyled'

export function RadioGroupFixture() {
  return (
    <YStack gap="3">
      <RadioGroup aria-label="Update interval" defaultValue="hourly">
        {['daily', 'hourly'].map((period) => (
          <XStack key={period} items="center" gap="2">
            <RadioGroup.Item id={period} value={period} aria-label={period}>
              <RadioGroup.Indicator />
            </RadioGroup.Item>
            <Label htmlFor={period}>{period}</Label>
          </XStack>
        ))}
      </RadioGroup>
      <RadioBehavior gap="2" aria-label="Unstyled interval" defaultValue="day">
        {['day', 'night'].map((name) => (
          <RadioBehavior.Item
            key={name}
            value={name}
            aria-label={name}
            borderWidth={1}
            width={28}
            height={28}
          >
            <RadioBehavior.Indicator width={12} height={12} bg="color" />
          </RadioBehavior.Item>
        ))}
      </RadioBehavior>
    </YStack>
  )
}
