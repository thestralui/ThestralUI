import { useState } from 'react'
import { Badge } from '@thestralui/private-ui/badge'
import { Button, Paragraph, XStack, YStack } from 'thestralui'

export const summary = 'Show how many messages are waiting in an inbox.'
export const variants =
  'Use solid for emphasis, soft for a quiet label and outline for an open surface. Set dot to show a compact status indicator.'
export const accessibility =
  'Give the count a label with its context. Readers hear the full number, including when the visual count reaches 99+.'

export default function Example() {
  const [unread, setUnread] = useState(99)
  return (
    <YStack gap="3" items="flex-start">
      <XStack gap="2" items="center">
        <Paragraph>Inbox</Paragraph>
        <Badge count={unread} aria-label={`${unread} unread messages`} />
      </XStack>
      <Button onPress={() => setUnread((value) => value + 1)}>Add message</Button>
    </YStack>
  )
}
