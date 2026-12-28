import { Check } from '@thestralui/local-icons'
import { useState } from 'react'
import { Checkbox, Label, Paragraph, XStack, YStack } from 'thestralui'

function PressSample({ disabled }: { disabled: boolean }) {
  const [presses, countPress] = useState(0)
  const name = disabled ? 'Disabled' : 'Enabled'
  const key = name.toLowerCase()
  const id = `${key}-checkbox`
  return (
    <YStack gap="2">
      <XStack items="center" gap="3">
        <Label htmlFor={id}>{name} checkbox</Label>
        <Checkbox
          id={id}
          testID={id}
          aria-label={`${name} checkbox`}
          disabled={disabled}
          size="lg"
          onPress={() => countPress((count) => count + 1)}
        >
          <Checkbox.Indicator>
            <Check />
          </Checkbox.Indicator>
        </Checkbox>
      </XStack>
      <Paragraph
        testID={`${key}-press-count`}
      >{`${name} press count: ${presses}`}</Paragraph>
    </YStack>
  )
}

export function CheckboxDisabledOnPress() {
  return (
    <YStack gap="3" padding="4">
      <PressSample disabled={false} />
      <PressSample disabled />
    </YStack>
  )
}
