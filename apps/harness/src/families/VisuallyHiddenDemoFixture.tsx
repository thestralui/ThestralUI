import { VisuallyHidden as UIHint } from 'thestralui/unstyled'
import { VisuallyHidden } from 'thestralui/visually-hidden'
import { useState } from 'react'
import { Button, Text, VisuallyHidden as BundleHint, XStack, YStack } from 'thestralui'

export function VisuallyHiddenDemoFixture() {
  const [show, setShow] = useState(false)
  return (
    <YStack gap="3" p="4">
      <Text>Itinerary</Text>
      <XStack gap="1" flexWrap="wrap">
        <Text>08:15</Text>
        <VisuallyHidden visible={show}>Departure from</VisuallyHidden>
        <Text>Oxford</Text>
      </XStack>
      <XStack gap="1" flexWrap="wrap">
        <Text>09:20</Text>
        <UIHint visible={show}>Change trains at</UIHint>
        <Text>Reading</Text>
      </XStack>
      <XStack gap="1" flexWrap="wrap">
        <Text>10:05</Text>
        <BundleHint visible={show}>Arrival at</BundleHint>
        <Text>London</Text>
      </XStack>
      <Button aria-pressed={show} onPress={() => setShow(!show)}>
        {show ? 'Hide descriptions' : 'Show descriptions'}
      </Button>
    </YStack>
  )
}
