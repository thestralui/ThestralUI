import { Square } from 'thestralui/shapes'
import { Square as UISquare } from 'thestralui/unstyled'
import { Square as BundleSquare, Text, XStack, YStack } from 'thestralui'

export function ShapesDemoFixture() {
  return (
    <YStack gap="2" p="4">
      <Text fontWeight="600">Trail difficulty</Text>
      <XStack items="center" gap="2">
        <Square size={18} bg="green-600" />
        <Text>Easy</Text>
      </XStack>
      <XStack items="center" gap="2">
        <UISquare size={18} bg="blue-600" />
        <Text>Intermediate</Text>
      </XStack>
      <XStack items="center" gap="2">
        <BundleSquare size={18} bg="red-600" />
        <Text>Advanced</Text>
      </XStack>
    </YStack>
  )
}
