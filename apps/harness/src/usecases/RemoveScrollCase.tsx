import { useState } from 'react'
import { Paragraph, Select, YStack } from 'thestralui'

const options = ['Apple', 'Banana', 'Orange', 'Grape']
export function RemoveScrollCase() {
  const [choice, setChoice] = useState('')
  return (
    <YStack padding="4" minHeight="web:200vh" gap="2">
      <Paragraph testID="scroll-marker">Scroll anchor</Paragraph>
      <YStack height={520} />
      <Select
        value={choice}
        onValueChange={setChoice}
        renderValue={(value) => options.find((name) => name.toLowerCase() === value)}
      >
        <Select.Trigger testID="rs-select-trigger" aria-label="Fruit">
          <Select.Value placeholder="Pick a fruit" />
          <Select.Icon />
        </Select.Trigger>
        <Select.Content data-testid="rs-select-content">
          <Select.Viewport testID="rs-select-viewport">
            <Select.Group aria-label="Fruit">
              {options.map((name) => {
                const value = name.toLowerCase()
                return (
                  <Select.Item key={value} value={value} testID={`rs-select-${value}`}>
                    <Select.ItemText>{name}</Select.ItemText>
                    <Select.ItemIndicator />
                  </Select.Item>
                )
              })}
            </Select.Group>
          </Select.Viewport>
        </Select.Content>
      </Select>
      <YStack height={1200} />
    </YStack>
  )
}
