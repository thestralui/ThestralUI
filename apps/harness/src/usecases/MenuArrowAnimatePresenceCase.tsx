import { AnimatePresence, Button, Menu, Paragraph, Popover, YStack } from 'thestralui'

const alignment = ['Start', 'End']

export function MenuArrowAnimatePresenceCase() {
  return (
    <YStack flex={1} p="4" gap="4" alignItems="center" justifyContent="center">
      <YStack gap="2" alignItems="center">
        <Paragraph>Alignment commands</Paragraph>
        <Menu offset={10}>
          <Menu.Trigger asChild>
            <Button testID="menu-trigger">Alignment</Button>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Content
              testID="menu-content"
              transition="100ms"
              scale="enter:0.9 exit:0.95"
              y="enter:-5px exit:-3px"
              opacity="enter:0 exit:0"
              borderRadius="4"
            >
              <Menu.Arrow
                testID="menu-arrow"
                borderColor="border-color"
                borderWidth={1}
              />
              {alignment.map((edge) => (
                <Menu.Item key={edge} textValue={edge}>
                  <Menu.ItemTitle>{edge}</Menu.ItemTitle>
                </Menu.Item>
              ))}
            </Menu.Content>
          </Menu.Portal>
        </Menu>
      </YStack>
      <YStack gap="2" alignItems="center">
        <Paragraph>Alignment panel</Paragraph>
        <Popover offset={10}>
          <Popover.Trigger asChild>
            <Button testID="popover-trigger">Inspect alignment</Button>
          </Popover.Trigger>
          <Popover.Content
            transition="100ms"
            y="enter:-4px exit:6px"
            opacity="enter:0 exit:0"
            bg="background"
            p="4"
            borderWidth={1}
            borderColor="border-color"
            borderRadius="4"
          >
            <AnimatePresence>
              <Popover.Arrow
                testID="popover-arrow"
                bg="background"
                borderWidth={1}
                borderColor="border-color"
              />
            </AnimatePresence>
            <YStack gap="2">
              {alignment.map((edge) => (
                <Button key={edge} size="sm">
                  {edge}
                </Button>
              ))}
            </YStack>
          </Popover.Content>
        </Popover>
      </YStack>
    </YStack>
  )
}
