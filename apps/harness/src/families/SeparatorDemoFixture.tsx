import { Separator } from '@thestralui/separator'
import { Separator as UISeparator } from '@thestralui/ui'
import { Text, XStack, YStack } from 'thestralui'

export function SeparatorDemoFixture() {
  return (
    <YStack gap="3" p="4" width="100%" maxWidth={360}>
      <Text fontWeight="600">Train ticket</Text>
      <Separator borderColor="color-10" testID="ticket-rule" />
      <XStack gap="3" items="center">
        <Text>Coach B</Text>
        <UISeparator borderColor="color-10" vertical height={24} testID="seat-rule" />
        <Text>Seat 14</Text>
      </XStack>
    </YStack>
  )
}
