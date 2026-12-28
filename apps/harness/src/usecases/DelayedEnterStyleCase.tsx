import { useState } from 'react'
import { Button, Square, YStack } from 'thestralui'

export function DelayedEnterStyleCase() {
  const [visible, setVisible] = useState(false)
  return (
    <YStack gap="2" padding="3">
      <Button testID="delayed-enter-show" onPress={() => setVisible(true)}>
        Show target
      </Button>
      <Button testID="delayed-enter-hide" onPress={() => setVisible(false)}>
        Hide target
      </Button>
      {visible && (
        <Square
          size={80}
          bg="blue-600"
          testID="delayed-enter-target"
          opacity="1 enter:0"
          transition={{ preset: 'quick', delay: 1000 }}
        />
      )}
    </YStack>
  )
}
