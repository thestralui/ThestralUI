import { useState } from 'react'
import { Button, Menu, Text, XStack, YStack } from 'thestralui'

export function MenuAnimatePositionToggleCase() {
  const [anchor, setAnchor] = useState<'fixed' | 'moving'>('fixed')

  return (
    <YStack p="4" gap="4">
      <Text>Choose a positioning mode</Text>
      <Menu placement="bottom-start">
        <XStack gap="4">
          <Menu.Trigger asChild>
            <Button testID="trigger-no-anim" onMouseEnter={() => setAnchor('fixed')}>
              Fixed
            </Button>
          </Menu.Trigger>
          <Menu.Trigger asChild>
            <Button testID="trigger-anim" onMouseEnter={() => setAnchor('moving')}>
              Moving
            </Button>
          </Menu.Trigger>
        </XStack>
        <Menu.Portal>
          <Menu.Content
            testID="menu-content"
            animatePosition={anchor === 'moving' ? true : undefined}
            minWidth={180}
            p="2"
            borderWidth={1}
            borderColor="border-color"
          >
            {['Align', 'Distribute'].map((command) => (
              <Menu.Item key={command} textValue={command}>
                <Menu.ItemTitle>{command}</Menu.ItemTitle>
              </Menu.Item>
            ))}
          </Menu.Content>
        </Menu.Portal>
      </Menu>
    </YStack>
  )
}
