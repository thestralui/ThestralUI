import { useReducer } from 'react'
import { Button, Square, YStack } from 'thestralui'

const paint = 'rgb(255, 0, 0) hover:rgb(0, 255, 0)'

export function ReanimatedStuckHoverCase() {
  const [larger, resize] = useReducer((v) => !v, false)
  return (
    <YStack gap="3" padding="4" alignItems="flex-start">
      <Square size={120} testID="stuck-instant" bg={paint} transition="0ms" />
      <Square size={120} testID="stuck-spring" bg={paint} transition="quick" />
      <Square
        size={larger ? 121 : 120}
        testID="stuck-rerender"
        bg={paint}
        transition="0ms"
      />
      <Button testID="bump-tick" onPress={resize}>
        Resize third sample
      </Button>
    </YStack>
  )
}
