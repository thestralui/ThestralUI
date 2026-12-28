import { AlignLeft, AlignCenter, AlignRight } from '@thestralui/local-icons'
import { useState } from 'react'
import { Button, Text, ToggleGroup, XGroup, YStack } from 'thestralui'

const alignmentOptions = [
  { value: 'left', label: 'Left', icon: AlignLeft },
  { value: 'center', label: 'Center', icon: AlignCenter },
  { value: 'right', label: 'Right', icon: AlignRight },
]

function AlignmentPicker({ pattern }: { pattern: 'a' | 'b' }) {
  const [alignment, select] = useState('')
  const prefix = `pattern-${pattern}`
  const title =
    pattern === 'a'
      ? 'Pattern A: XGroup.Item wraps ToggleGroup.Item'
      : 'Pattern B: ToggleGroup.Item asChild wraps XGroup.Item'

  return (
    <YStack gap="2">
      <Text>{title}</Text>
      <Text fontSize="2" color="color-10">
        value: {alignment || 'none'}
      </Text>
      <ToggleGroup
        aria-label={title}
        testID={`${prefix}-toggle-group`}
        type="single"
        value={alignment}
        onValueChange={select}
      >
        <XGroup testID={`${prefix}-xgroup`} rounded="10">
          {alignmentOptions.map(({ value, label, icon: Icon }) => {
            const id = `${prefix}-${value}`
            if (pattern === 'b') {
              return (
                <ToggleGroup.Item key={value} asChild value={value} aria-label={label}>
                  <XGroup.Item>
                    <Button testID={id} aria-label={label} icon={Icon} />
                  </XGroup.Item>
                </ToggleGroup.Item>
              )
            }
            return (
              <XGroup.Item key={value}>
                <ToggleGroup.Item
                  value={value}
                  testID={id}
                  aria-label={label}
                  borderRadius="10"
                >
                  <Icon size={16} />
                </ToggleGroup.Item>
              </XGroup.Item>
            )
          })}
        </XGroup>
      </ToggleGroup>
    </YStack>
  )
}

export function ToggleGroupXGroupCase() {
  return (
    <YStack gap="8" padding="4">
      <AlignmentPicker pattern="a" />
      <AlignmentPicker pattern="b" />
    </YStack>
  )
}
