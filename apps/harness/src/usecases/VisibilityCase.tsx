import { useState } from 'react'
import { Button, Square, Text, YStack } from 'thestralui'

function Target({ control, hidden }: { control?: boolean; hidden?: boolean }) {
  const [count, pressed] = useState(0)
  const label = control ? 'visible' : 'hidden'
  return (
    <YStack gap="2">
      <Square
        size={120}
        testID={control ? 'vis-box-control' : 'vis-box'}
        visibility={hidden ? 'hidden' : 'visible'}
        bg={control ? 'customBlue' : 'customRed'}
        onPress={() => pressed((n) => n + 1)}
      />
      <Text testID={`vis-pressed-${label}`}>{`pressed ${label}: ${count}`}</Text>
    </YStack>
  )
}
export function VisibilityCase() {
  const [hidden, setHidden] = useState(true)
  return (
    <YStack gap="2" padding="3">
      <Text testID="vis-state">{`hidden: ${hidden}`}</Text>
      <Button testID="vis-toggle" onPress={() => setHidden(!hidden)}>
        Toggle visibility
      </Button>
      <Target hidden={hidden} />
      <Target control />
    </YStack>
  )
}
