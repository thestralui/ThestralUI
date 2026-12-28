import { AnimatePresence } from '@thestralui/animate-presence'
import { useState } from 'react'
import { Button, Square, XStack, YStack } from 'thestralui'

export function ExitStyleNewKeyCase() {
  const [mounted, mount] = useState(true)
  return (
    <YStack gap="3" padding="4">
      <XStack gap="3">
        <Button testID="exit-new-key-show" onPress={() => mount(true)}>
          Mount sample
        </Button>
        <Button testID="exit-new-key-hide" onPress={() => mount(false)}>
          Start exit
        </Button>
      </XStack>
      <XStack height={120} alignItems="center">
        <AnimatePresence>
          {mounted && (
            <Square
              key="sample"
              id="exit-new-key-target"
              testID="exit-new-key-target"
              size={80}
              bg="blue-600"
              transition="300ms"
              borderColor="red-600"
              transform={[{ matrix: [1, 0, 0, 1, 0, 0] }]}
              y="exit:40px"
              borderWidth="exit:10px"
            />
          )}
        </AnimatePresence>
      </XStack>
    </YStack>
  )
}
