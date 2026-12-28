import { Button, Menu, Text, XStack, YStack } from 'thestralui'

export function MenuMultiTriggerCase() {
  return (
    <YStack p="4" gap="4">
      <Text>Shared entry commands</Text>
      <Menu placement="bottom-start">
        <XStack gap="4">
          <Menu.Trigger asChild>
            <Button testID="trigger-a">Inbox</Button>
          </Menu.Trigger>
          <Menu.Trigger asChild>
            <Button testID="trigger-b">Outbox</Button>
          </Menu.Trigger>
          <Menu.Trigger asChild>
            <Button testID="trigger-c">Archive</Button>
          </Menu.Trigger>
        </XStack>
        <Menu.Portal>
          <Menu.Content
            testID="menu-content"
            minWidth={180}
            p="2"
            borderWidth={1}
            borderColor="border-color"
          >
            {['Sort', 'Filter', 'Find'].map((label, i) => (
              <Menu.Item key={label} testID={`menu-item-${i + 1}`} textValue={label}>
                <Menu.ItemTitle>{label}</Menu.ItemTitle>
              </Menu.Item>
            ))}
          </Menu.Content>
        </Menu.Portal>
      </Menu>
    </YStack>
  )
}
