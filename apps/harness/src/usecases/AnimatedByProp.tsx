import { useState } from 'react'
import { Button, Square, YStack } from 'thestralui'

export function AnimatedByProp() {
  const [expanded, setExpanded] = useState(false)
  const opacity = expanded ? 1 : 0.5
  const scale = expanded ? 1.2 : 1

  return (
    <YStack p="4" gap="4">
      <Button testID="toggle-trigger" onPress={() => setExpanded((value) => !value)}>
        {expanded ? 'Contract samples' : 'Expand samples'}
      </Button>
      <Square
        testID="explicit-default"
        size={100}
        animatedBy="default"
        transition="bouncy"
        opacity={opacity}
        scale={scale}
        bg={expanded ? 'blue-600' : 'red-600'}
      />
      <Square
        testID="context-driver"
        size={100}
        transition="bouncy"
        opacity={opacity}
        scale={scale}
        bg={expanded ? 'green-600' : 'purple-600'}
      />
    </YStack>
  )
}
