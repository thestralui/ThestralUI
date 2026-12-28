import { useState } from 'react'
import { Checkbox, RadioGroup, Select, Text, YStack } from 'thestralui'

export function NativeFormTargetsCase() {
  const [mode, setMode] = useState('')
  return (
    <YStack padding="6" gap="6" items="flex-start">
      <Checkbox native="web" aria-label="Include stops" width={16} height={16} />
      <RadioGroup native value={mode} onValueChange={setMode}>
        <RadioGroup.Item value="walk" aria-label="Walk" />
      </RadioGroup>
      <Text testID="active-mode">{mode}</Text>
      <Select native="web" defaultValue="home">
        <Select.Trigger id="destination-label" aria-label="Destination" />
        <Select.Group
          aria-labelledby="destination-label"
          width={16}
          height={16}
          maxHeight={16}
          padding={0}
        >
          <Select.Item value="home">
            <Select.ItemText>Home</Select.ItemText>
          </Select.Item>
        </Select.Group>
      </Select>
    </YStack>
  )
}
