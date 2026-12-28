import { Square, View, XStack, YStack } from 'thestralui'

export function PseudoTransitionCase() {
  return (
    <YStack gap="4" padding="4" alignItems="flex-start">
      <Square
        size={100}
        testID="scenario-1-target"
        transition="1000ms hover:200ms"
        bg="blue-600 hover:red-600"
      />
      <Square
        size={100}
        testID="scenario-2-target"
        transition="1000ms press:200ms"
        bg="green-600 press:purple-600"
      />
      <Square
        size={100}
        testID="scenario-3-target"
        transition="1000ms hover:400ms press:200ms"
        bg="orange-600 hover:yellow-600 press:pink-600"
      />
      <XStack group="testy" testID="scenario-4-container" padding="4" bg="gray-200">
        <Square
          size={100}
          testID="scenario-4-target"
          transition="1000ms group-hover/testy:200ms"
          opacity="0.3 group-hover/testy:1"
          bg="#06b6d4"
        />
      </XStack>
      <View
        width={100}
        height={100}
        testID="scenario-5-target"
        tabIndex={0}
        transition="1000ms focus:200ms"
        bg="purple-600 focus:blue-600"
        outlineColor="focus:blue-600"
        outlineStyle="focus:solid"
        outlineWidth="focus:2px"
      />
      <Square
        size={100}
        testID="scenario-6-target"
        transition="1000ms hover:200ms"
        opacity="0.3 hover:1"
        bg="gray-600"
      />
    </YStack>
  )
}
export default PseudoTransitionCase
