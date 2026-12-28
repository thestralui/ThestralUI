import { Circle, Square, XStack } from 'thestralui'

export function ShapesFixture() {
  return (
    <XStack gap="3">
      <Square size={80} bg="color-5" />
      <Circle size={100} bg="color-8" />
    </XStack>
  )
}
