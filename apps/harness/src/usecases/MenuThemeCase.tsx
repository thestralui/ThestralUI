import { Button, Menu, Theme, YStack } from 'thestralui'

export function MenuThemeCase() {
  return (
    <Theme name="blue">
      <YStack
        testID="themed-container"
        bg="background"
        p="4"
        borderRadius="4"
        alignItems="flex-start"
      >
        <Menu offset={8} placement="bottom-start">
          <Menu.Trigger asChild>
            <Button testID="menu-trigger">Choose ink</Button>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Content
              testID="menu-content"
              bg="background"
              minWidth={180}
              p="2"
              borderColor="border-color"
              borderWidth={1}
            >
              {['Cobalt', 'Indigo'].map((ink, i) => (
                <Menu.Item key={ink} testID={`menu-item-${i + 1}`} textValue={ink}>
                  <Menu.ItemTitle>{ink}</Menu.ItemTitle>
                </Menu.Item>
              ))}
            </Menu.Content>
          </Menu.Portal>
        </Menu>
      </YStack>
    </Theme>
  )
}
