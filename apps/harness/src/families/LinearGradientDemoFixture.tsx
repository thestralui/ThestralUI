import { LinearGradient } from '@thestralui/linear-gradient'
import { useState } from 'react'
import { Button, Text, YStack } from 'thestralui'

export function LinearGradientDemoFixture() {
  const [reverse, setReverse] = useState(false)
  return (
    <YStack p="4" gap="3" width="100%" maxWidth={320}>
      <Text>Elevation map key</Text>
      <LinearGradient
        testID="elevation"
        height={40}
        colors={['teal-700', 'teal-200']}
        start={[reverse ? 1 : 0, 0]}
        end={[reverse ? 0 : 1, 0]}
      />
      <Text>{reverse ? 'High to low' : 'Low to high'}</Text>
      <Button onPress={() => setReverse(!reverse)}>Reverse scale</Button>
    </YStack>
  )
}
