import { Badge } from '@thestralui/private-ui/badge'
import { Avatar, Paragraph, Theme, XStack, YStack } from 'thestralui'

export function BadgeFixture() {
  return (
    <YStack gap="4" items="flex-start">
      <XStack gap="3" items="center">
        <Badge size="small">New</Badge>
        <Theme name="accent">
          <Badge variant="soft">In review</Badge>
        </Theme>
        <Badge size="large" variant="outline">
          Archived
        </Badge>
      </XStack>
      <XStack gap="3" items="center">
        <YStack position="relative">
          <Avatar circular size="14" aria-hidden>
            <Avatar.Fallback bg="background-hover" items="center" justify="center">
              <Paragraph>AL</Paragraph>
            </Avatar.Fallback>
          </Avatar>
          <Badge dot placement="top-end" aria-label="Online" />
        </YStack>
        <Paragraph>Ada Lin</Paragraph>
      </XStack>
      <XStack gap="2" items="center">
        <Paragraph>Unread messages</Paragraph>
        <Badge count={120} aria-label="120 unread messages" />
      </XStack>
    </YStack>
  )
}
