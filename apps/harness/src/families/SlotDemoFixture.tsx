import { Slot, Slottable } from 'thestralui/styling'
import { useState } from 'react'
import { Button, Text, YStack } from 'thestralui'

export function SlotDemoFixture() {
  const [quantity, setQuantity] = useState(1)
  return (
    <YStack p="4" gap="3">
      <Text>Tickets in basket · {quantity}</Text>
      <Slot onPress={() => setQuantity(quantity + 1)} aria-label="Add ticket">
        <Text aria-hidden>＋</Text>
        <Slottable>
          <Button>Add ticket</Button>
        </Slottable>
      </Slot>
    </YStack>
  )
}
