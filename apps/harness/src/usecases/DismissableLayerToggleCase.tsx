import { Dismissable } from '@thestralui/dismissable'
import { useState } from 'react'
import { Button, Text, View, YStack } from 'thestralui'

export function DismissableLayerToggleCase() {
  const [blocked, setBlocked] = useState([true, true])
  const [outside, count] = useState(0)
  return (
    <YStack gap="3" padding="3">
      <YStack pointerEvents="auto" gap="2">
        {blocked.map((flag, i) => (
          <Button
            key={i}
            id={`toggle-layer${i + 1}`}
            onPress={() => setBlocked((old) => old.map((b, j) => (j === i ? !b : b)))}
          >
            {`layer${i + 1} disable: ${flag}`}
          </Button>
        ))}
      </YStack>
      <Button id="outside-button" onPress={() => count((n) => n + 1)}>
        Outside
      </Button>
      <Text id="outside-clicks">{outside}</Text>
      {blocked.map((flag, i) => (
        <Dismissable key={i} disableOutsidePointerEvents={flag}>
          <View id={`layer${i + 1}`}>
            <Text>{`Layer ${i + 1}`}</Text>
          </View>
        </Dismissable>
      ))}
    </YStack>
  )
}
