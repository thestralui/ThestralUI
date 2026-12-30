import { useState } from 'react'
import { Empty } from '@thestralui/private-ui/empty'
import { Backpack } from 'thestralui/icons'
import { Button, Card, Paragraph, YStack } from 'thestralui'

export function EmptyFixture() {
  const [saved, setSaved] = useState(false)

  return (
    <Card width="100%" maxW={320} borderWidth={1} borderColor="border-color">
      {saved ? (
        <YStack gap="3" p="4" items="center">
          <Paragraph>Cedar Loop</Paragraph>
          <Button onPress={() => setSaved(false)}>Remove trail</Button>
        </YStack>
      ) : (
        <Empty size="lg" aria-labelledby="saved-trails-title">
          <Empty.Icon>
            <Backpack />
          </Empty.Icon>
          <Empty.Title id="saved-trails-title">No saved trails</Empty.Title>
          <Empty.Description>
            Save a trail to find it here when you plan your next walk.
          </Empty.Description>
          <Empty.Actions>
            <Button onPress={() => setSaved(true)}>Save Cedar Loop</Button>
          </Empty.Actions>
        </Empty>
      )}
    </Card>
  )
}
