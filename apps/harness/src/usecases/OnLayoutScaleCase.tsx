import { useCallback, useState } from 'react'
import type { LayoutChangeEvent } from 'react-native'
import { Button, Square, Text, YStack } from 'thestralui'

function useSize() {
  const [size, setSize] = useState('waiting...')
  const measure = useCallback(({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    setSize(`${layout.width}x${layout.height}`)
  }, [])
  return { measure, size }
}
export function OnLayoutScaleCase() {
  const normal = useSize()
  const scaled = useSize()
  const [revision, remount] = useState(0)
  return (
    <YStack padding="4" gap="4">
      <Button testID="trigger-relayout" onPress={() => remount((n) => n + 1)}>
        Measure again
      </Button>
      <YStack key={revision} gap="2">
        <Square
          testID="box-no-scale"
          size={200}
          bg="blue-600"
          onLayout={normal.measure}
        />
        <Text testID="layout-no-scale">No Scale: {normal.size}</Text>
        <Square
          testID="box-with-scale"
          size={200}
          bg="red-600"
          scale={0.5}
          onLayout={scaled.measure}
        />
        <Text testID="layout-with-scale">With Scale: {scaled.size}</Text>
      </YStack>
    </YStack>
  )
}
