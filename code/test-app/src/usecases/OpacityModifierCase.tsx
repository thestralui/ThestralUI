import { useState } from 'react'
import { Button, Square, isWeb, styled, Text, YStack } from 'thestralui'

const AlphaSample = styled(Square, {
  variants: { faded: { true: { backgroundColor: 'customRed/50' } } } as const,
})
const fills = {
  'red-50': 'customRed/50',
  'blue-75': 'customBlue/75',
  'green-25': 'customGreen/25',
  full: 'customRed/100',
  zero: 'customRed/0',
} as const
export function OpacityModifierCase() {
  const [blue, setBlue] = useState(false)
  return (
    <YStack gap="2" padding="3">
      {Object.entries(fills).map(([id, color]) => (
        <Square size={40} key={id} testID={`opacity-bg-${id}`} bg={color} />
      ))}
      <YStack testID="opacity-text-container">
        <Text
          testID="opacity-text"
          color={isWeb ? 'red-800/90 dark:red-300/90' : 'customRed/50'}
        >
          Alpha text
        </Text>
      </YStack>
      <Square
        size={40}
        testID="opacity-border"
        borderWidth={2}
        borderColor="customRed/30"
      />
      <AlphaSample size={40} testID="opacity-variant" faded />
      <Square size={40} testID="opacity-hover" bg="customBlue/100 hover:customBlue/50" />
      <Square
        size={40}
        testID="opacity-animated"
        transition="500ms"
        bg={blue ? 'customBlue/75' : 'customRed/50'}
      />
      <Button testID="opacity-toggle" onPress={() => setBlue(!blue)}>
        Toggle color
      </Button>
      <Square size={40} testID="opacity-theme-bg" bg="background/50" />
    </YStack>
  )
}
