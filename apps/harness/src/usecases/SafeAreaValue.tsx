import { View, YStack } from 'thestralui'

export function SafeAreaValue() {
  return (
    <YStack gap="2" width={120}>
      <View testID="safe-padding" height={48} padding="safe" />
      <View testID="safe-padding-top" height={48} padding="4" pt="safe" />
      <View
        testID="safe-padding-x"
        height={48}
        paddingVertical="4"
        paddingHorizontal="safe"
      />
      <View position="relative" height={48}>
        <View testID="safe-inset" position="absolute" inset="safe" />
      </View>
      <View testID="safe-top" position="relative" top="safe" height={48} />
    </YStack>
  )
}
