import { Button, Menu, ScrollView, YStack } from 'thestralui'

function AnchoredCommands() {
  return (
    <Menu>
      <Menu.Trigger asChild>
        <Button testID="menu-trigger">Choose a row action</Button>
      </Menu.Trigger>
      <Menu.Portal zIndex={100}>
        <Menu.Content
          testID="menu-content"
          minWidth={200}
          p="2"
          borderWidth={1}
          borderColor="border-color"
        >
          {['Move', 'Duplicate'].map((action, i) => (
            <Menu.Item
              key={action}
              testID={`menu-item-${i + 1}`}
              textValue={action}
              px={8}
              py={6}
            >
              <Menu.ItemTitle>{action}</Menu.ItemTitle>
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  )
}

function ScrollRows({ section }: { section: string }) {
  return Array.from({ length: 30 }, (_, index) => (
    <YStack key={index} height={40} justifyContent="center">
      <Button size="sm" variant="quiet">
        {section} row {index + 1}
      </Button>
    </YStack>
  ))
}

export function MenuDismissOnScrollCase() {
  return (
    <YStack testID="page" minHeight={2000} padding="4" gap="4">
      <ScrollView
        testID="unrelated-scroll"
        height={160}
        borderWidth={1}
        borderColor="border-color"
      >
        <ScrollRows section="Reference" />
      </ScrollView>
      <ScrollView
        testID="trigger-scroll"
        height={160}
        borderWidth={1}
        borderColor="border-color"
      >
        <AnchoredCommands />
        <ScrollRows section="Entry" />
      </ScrollView>
    </YStack>
  )
}
