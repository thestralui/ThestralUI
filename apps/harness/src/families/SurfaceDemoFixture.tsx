import { useState } from 'react'
import { Surface, Text, YStack } from 'thestralui'

export function SurfaceDemoFixture() {
  const [selected, choose] = useState('Standard')
  return (
    <YStack gap="3" p="4" width="100%" maxWidth={360}>
      <Text>Delivery method · {selected}</Text>
      {['Standard', 'Express'].map((method) => (
        <Surface
          key={method}
          interactive
          role="button"
          aria-pressed={selected === method}
          onPress={() => choose(method)}
          filled={selected === method}
          outlined
          rounded
          p="4"
        >
          <Text>{method}</Text>
          <Text>
            {method === 'Standard' ? 'Three business days' : 'Next business day'}
          </Text>
        </Surface>
      ))}
    </YStack>
  )
}
