import { useState } from 'react'
import { Button, Fieldset, Input, Label, Text, YStack } from 'thestralui'

export function FieldsetDemoFixture() {
  const [pickup, setPickup] = useState(false)
  return (
    <YStack gap="3" width="100%" maxWidth={460}>
      <Button onPress={() => setPickup(!pickup)}>
        {pickup ? 'Deliver my order' : 'Collect in store'}
      </Button>
      <Fieldset disabled={pickup} opacity={pickup ? 0.6 : 1} gap="2">
        <Text render="legend" fontWeight="600">
          Delivery address
        </Text>
        <Label htmlFor="street">Street</Label>
        <Input id="street" />
        <Label htmlFor="postcode">Postal code</Label>
        <Input id="postcode" />
      </Fieldset>
      <Text>
        {pickup ? 'No address needed for pickup.' : 'Enter a delivery address.'}
      </Text>
    </YStack>
  )
}
