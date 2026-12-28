import { Square, Text, useMedia, YStack } from 'thestralui'

export function MotionReduceCase() {
  const preference = useMedia()
  return (
    <YStack gap="2">
      <Text testID="motion-safe-state">{`motionSafe: ${preference.motionSafe}`}</Text>
      <Square
        id="motion-safe-swatch"
        testID="motion-safe-swatch"
        size={64}
        bg="red motionSafe:blue"
      />
      <Text testID="motion-reduce-state">{`motionReduce: ${preference.motionReduce}`}</Text>
      <Square
        id="motion-swatch"
        testID="motion-swatch"
        size={64}
        bg="yellow motionReduce:lime"
      />
    </YStack>
  )
}
