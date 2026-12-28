import { useState } from 'react'
import { Button, EnsureFlexed, Text, YStack } from 'thestralui'

export function EnsureFlexedDemoFixture() {
  const [compact, setCompact] = useState(false)
  return (
    <YStack p="4" gap="3" width="100%" maxWidth={400}>
      <Button onPress={() => setCompact(!compact)}>Change column width</Button>
      <YStack
        testID="address-column"
        position="relative"
        width={compact ? '55%' : '100%'}
        p="3"
        bg="color-3"
        gap="2"
      >
        <EnsureFlexed testID="column-measure" />
        <Text>Delivery address</Text>
        <Text>12 Alder Street, North Harbour, Wellington</Text>
      </YStack>
    </YStack>
  )
}
