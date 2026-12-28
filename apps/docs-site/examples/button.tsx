import { useState } from 'react'
import { Button, Text, YStack } from 'thestralui'

export const summary = 'Count sightings with a pressable action.'
export const variants =
  'Use outlined for a secondary action, quiet for a low-emphasis action and size to set the touch target.'
export const accessibility =
  'A visible verb names the action. The status text announces the count after activation.'

export default function Example() {
  const [sightings, setSightings] = useState(0)
  return (
    <YStack items="flex-start" gap={12}>
      <Button size="md" onPress={() => setSightings(sightings + 1)}>
        Record sighting
      </Button>
      <Text role="status">Sightings recorded: {sightings}</Text>
    </YStack>
  )
}
