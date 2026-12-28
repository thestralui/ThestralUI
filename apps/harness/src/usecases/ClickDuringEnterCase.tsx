import { AnimatePresence } from '@thestralui/animate-presence'
import { useState } from 'react'
import { Button, Square, XStack, YStack } from 'thestralui'

export function ClickDuringEnterCase() {
  const [mounted, mount] = useState(false)
  return (
    <YStack gap="3" padding="4">
      <XStack gap="3">
        <Button testID="click-enter-show" onPress={() => mount(true)}>
          Mount sample
        </Button>
        <Button testID="click-enter-hide" onPress={() => mount(false)}>
          Start exit
        </Button>
      </XStack>
      <XStack height={120} alignItems="center">
        <AnimatePresence>
          {mounted && (
            <Square
              key="sample"
              id="click-enter-target"
              testID="click-enter-target"
              size={80}
              bg="blue-600"
              transition={{ properties: 'transform, opacity', preset: 'medium' }}
              opacity="1 enter:0 exit:0"
              y="0 enter:-10px exit:5px"
              scale="1 enter:0.93 exit:0.93"
            />
          )}
        </AnimatePresence>
      </XStack>
    </YStack>
  )
}
