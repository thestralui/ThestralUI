import { Square, Text, Theme, View, YStack } from 'thestralui'

export function FlatValueProgramsCase() {
  return (
    <YStack gap="2" padding="3">
      <Square testID="flat-background" size={48} backgroundColor="red hover:blue" />
      <View testID="flat-padding" p="4 max-sm:6" />
      <Theme name="dark">
        <Text
          testID="flat-theme"
          color="red dark:blue"
          backgroundColor="black dark:white"
        >
          Theme clause
        </Text>
      </Theme>
      <Square
        testID="flat-forward-merge"
        size={48}
        backgroundColor="red hover:blue"
        bg="green"
      />
      <Square testID="flat-opacity" size={48} opacity="0.5 hover:1" />
    </YStack>
  )
}
