import { Spacer } from 'thestralui/spacer'
import { Spacer as UISpacer } from 'thestralui/unstyled'
import { Spacer as BundleSpacer, Text, XStack, YStack } from 'thestralui'

export function SpacerDemoFixture() {
  return (
    <YStack p="4">
      <Text fontWeight="600">Order summary</Text>
      <Spacer direction="vertical" size="3" />
      <XStack items="center">
        <Text>Gallery tickets</Text>
        <UISpacer direction="horizontal" size="4" />
        <Text>× 2</Text>
      </XStack>
      <BundleSpacer direction="vertical" size="2" />
      <Text>Total £24</Text>
    </YStack>
  )
}
