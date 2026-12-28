import { Heart, Star } from '@thestralui/local-icons'
import { XStack, YStack } from 'thestralui'

export function IconFillStroke() {
  return (
    <YStack gap="2">
      <XStack gap="2">
        <Heart testID="stroke-plain-red" stroke="red" />
        <Heart testID="stroke-token" stroke="color-10" />
      </XStack>
      <XStack gap="2">
        <Star testID="fill-plain" fill="orange" stroke="orange" />
        <Star testID="fill-token" fill="color-10" stroke="color-10" />
      </XStack>
      <XStack gap="2">
        <Heart testID="strokeWidth-number" strokeWidth={4} />
        <Heart testID="strokeWidth-token" strokeWidth="1" />
      </XStack>
    </YStack>
  )
}
