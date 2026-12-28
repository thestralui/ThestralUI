import { Button, Menu, Text, XStack, YStack } from 'thestralui'

export function MenuAnimatePositionCase() {
  return (
    <YStack p="4" gap="4">
      <Text>Anchor selection</Text>
      <Menu placement="bottom-start">
        <XStack gap="8">
          <Menu.Trigger asChild>
            <Button testID="trigger-left">West</Button>
          </Menu.Trigger>
          <Menu.Trigger asChild>
            <Button testID="trigger-right">East</Button>
          </Menu.Trigger>
        </XStack>
        <Menu.Portal>
          <Menu.Content
            animatePosition
            testID="menu-content"
            minWidth={180}
            p="2"
            borderWidth={1}
            borderColor="border-color"
          >
            {['Pin', 'Unpin'].map((command, i) => (
              <Menu.Item testID={`menu-item-${i + 1}`} key={command} textValue={command}>
                <Menu.ItemTitle>{command}</Menu.ItemTitle>
              </Menu.Item>
            ))}
          </Menu.Content>
        </Menu.Portal>
      </Menu>
    </YStack>
  )
}
