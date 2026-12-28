import { Button, Menu, YStack } from 'thestralui'

export function ScrollableMenuEntries({ count }: { count: number }) {
  return (
    <Menu.Portal zIndex={100}>
      <Menu.Content
        testID="menu-content"
        minWidth={200}
        p="2"
        bg="background"
        borderWidth={1}
        borderColor="border-color"
      >
        <Menu.ScrollView testID="menu-scroll-view">
          {Array.from({ length: count }, (_, i) => {
            const label = `Entry ${i + 1}`
            return (
              <Menu.Item
                key={label}
                testID={`menu-item-${i + 1}`}
                textValue={label}
                px={8}
                py={6}
                borderRadius={4}
                bg="focus:background-hover"
              >
                <Menu.ItemTitle>{label}</Menu.ItemTitle>
              </Menu.Item>
            )
          })}
        </Menu.ScrollView>
      </Menu.Content>
    </Menu.Portal>
  )
}

export function MenuAutoResizeCase() {
  return (
    <YStack
      testID="container"
      height="web:100vh"
      p="4"
      justifyContent="center"
      alignItems="center"
    >
      <Menu placement="bottom-start">
        <Menu.Trigger asChild>
          <Button testID="menu-trigger">Browse entries</Button>
        </Menu.Trigger>
        <ScrollableMenuEntries count={20} />
      </Menu>
    </YStack>
  )
}
