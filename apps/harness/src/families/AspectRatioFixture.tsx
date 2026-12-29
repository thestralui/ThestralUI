import { AspectRatio } from '@thestralui/private-ui/aspect-ratio'
import { Image, Text, YStack } from 'thestralui'

import { TEST_IMAGE_WIDE } from '../usecases/testImage'

export function AspectRatioFixture() {
  return (
    <YStack testID="aspect-ratio-container" width="100%" maxWidth={320} gap="4">
      <AspectRatio testID="aspect-ratio-frame" ratio={16 / 9}>
        <Image
          src={TEST_IMAGE_WIDE}
          alt="Two color bands in a landscape frame"
          width="100%"
          height="100%"
          objectFit="cover"
        />
      </AspectRatio>
      <AspectRatio
        testID="aspect-ratio-square"
        size="8"
        borderWidth={1}
        borderColor="color"
      >
        <YStack flex={1} items="center" justify="center">
          <Text>1:1</Text>
        </YStack>
      </AspectRatio>
    </YStack>
  )
}
