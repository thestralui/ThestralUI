import { View, XStack } from 'thestralui'

export function ProgramBlockDeliveryLate() {
  return (
    <XStack gap="2">
      <View
        testID="late-only"
        width={48}
        height={48}
        bg="rgb(200, 200, 200)"
        opacity="0.25 hover:0.75"
      />
      <View
        testID="late-shared"
        height={48}
        width={48}
        backgroundColor="rgb(10, 20, 30) hover:rgb(40, 50, 60)"
      />
    </XStack>
  )
}
