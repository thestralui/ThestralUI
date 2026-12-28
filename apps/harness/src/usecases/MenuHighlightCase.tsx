import { Button, Menu, Text, YStack } from 'thestralui'

export function MenuHighlightCase() {
  return (
    <YStack p="4" gap="4" alignItems="flex-start">
      <Text>Choose a marker</Text>
      <Menu placement="bottom-start">
        <Menu.Trigger asChild>
          <Button testID="menu-trigger">Markers</Button>
        </Menu.Trigger>
        <Menu.Portal zIndex={100}>
          <Menu.Content
            testID="menu-content"
            p="2"
            minWidth={200}
            bg="background"
            borderWidth={1}
            borderColor="border-color"
          >
            {['Circle', 'Square', 'Triangle'].map((shape, i) => (
              <Menu.Item
                key={shape}
                testID={`menu-item-${i + 1}`}
                textValue={shape}
                px={8}
                py={6}
                bg="press:background-press focus:background-hover"
              >
                <Menu.ItemTitle>{shape}</Menu.ItemTitle>
              </Menu.Item>
            ))}
          </Menu.Content>
        </Menu.Portal>
      </Menu>
    </YStack>
  )
}
