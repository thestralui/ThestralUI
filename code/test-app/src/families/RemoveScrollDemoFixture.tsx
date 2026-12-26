import { RemoveScroll } from '@thestralui/remove-scroll'
import { useState } from 'react'
import { Button, ScrollView, Text, YStack } from 'thestralui'

export function RemoveScrollDemoFixture() {
  const [open, setOpen] = useState(false)
  return (
    <YStack p="4" gap="3" width="100%" maxWidth={360}>
      <Text>Review the route before booking.</Text>
      <Button aria-expanded={open} onPress={() => setOpen(!open)}>
        {open ? 'Close stops' : 'Show stops'}
      </Button>
      {open && (
        <RemoveScroll enabled>
          <ScrollView height={156} bg="color-3" aria-label="Route stops">
            {[
              'Market Square',
              'Old Town',
              'Victoria Park',
              'Hill Street',
              'New Bridge',
              'Riverside',
              'Museum',
              'City Hall',
            ].map((stop) => (
              <Text key={stop} p="3">
                {stop}
              </Text>
            ))}
          </ScrollView>
        </RemoveScroll>
      )}
    </YStack>
  )
}
