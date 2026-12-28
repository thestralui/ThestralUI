import { useState } from 'react'
import { Button, Square, XStack, YStack } from 'thestralui'

export function ReanimatedEmitterLatchCase() {
  const [selected, select] = useState(false)
  const [blue, changePaint] = useState(false)
  return (
    <YStack gap="3" padding="4">
      <XStack gap="3">
        <Square
          size={120}
          testID="latch-square"
          transition="0ms"
          bg={
            selected
              ? 'rgb(0, 0, 255) hover:rgb(0, 0, 255)'
              : 'rgb(255, 0, 0) hover:rgb(0, 255, 0)'
          }
        />
        <Button testID="toggle-active" onPress={() => select((v) => !v)}>
          Change selection
        </Button>
      </XStack>
      <XStack gap="3">
        <Square
          size={120}
          testID="named-color-square"
          transition="500ms"
          bg={blue ? 'blue' : 'red'}
        />
        <Button testID="toggle-named-color" onPress={() => changePaint((v) => !v)}>
          Change paint
        </Button>
      </XStack>
    </YStack>
  )
}
