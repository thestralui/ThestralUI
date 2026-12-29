import { Kbd } from '@thestralui/private-ui/kbd'
import { Text, XStack, YStack } from 'thestralui'
import { mount } from './mount'

function CommandMenuShortcuts() {
  return (
    <YStack gap="3">
      <XStack gap="3" items="center">
        <Text>Open command menu</Text>
        <Kbd keys={['Mod', 'K']} />
      </XStack>
      <XStack gap="3" items="center">
        <Text>Close command menu</Text>
        <Kbd>Escape</Kbd>
      </XStack>
    </YStack>
  )
}

mount(CommandMenuShortcuts)
