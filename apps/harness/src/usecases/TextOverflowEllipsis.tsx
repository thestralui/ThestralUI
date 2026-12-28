import { Text, YStack } from 'thestralui'

const line =
  'The narrow column truncates a sentence that would normally wrap across several lines.'

export function TextOverflowEllipsis() {
  return (
    <YStack width={128} gap="2">
      <Text
        testID="text-overflow-ellipsis"
        textOverflow="ellipsis"
        overflow="hidden"
        whiteSpace="nowrap"
      >
        {line}
      </Text>
      <Text
        testID="text-overflow-ellipsis-with-numlines"
        textOverflow="ellipsis"
        overflow="hidden"
        numberOfLines={2}
      >
        {line}
      </Text>
    </YStack>
  )
}
