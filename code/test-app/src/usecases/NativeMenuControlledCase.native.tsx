import { useState } from 'react'
import { Button, ContextMenu, Menu, Text, YStack } from 'thestralui'

export function NativeMenuControlledCase() {
  const [opened, setOpened] = useState<'menu' | 'context' | null>(null)
  const [result, setResult] = useState('None')
  return (
    <YStack gap="4">
      <Button testID="present-menu" onPress={() => setOpened('menu')}>
        Show menu
      </Button>
      <Button testID="present-context" onPress={() => setOpened('context')}>
        Show context menu
      </Button>
      <Menu
        native
        open={opened === 'menu'}
        onOpenChange={(open) => setOpened(open ? 'menu' : null)}
      >
        <Menu.Trigger asChild>
          <Button>Commands</Button>
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item key="details" onSelect={() => setResult('Menu selected')}>
            <Menu.ItemTitle>Details</Menu.ItemTitle>
          </Menu.Item>
        </Menu.Content>
      </Menu>
      <ContextMenu
        native
        open={opened === 'context'}
        onOpenChange={(open) => setOpened(open ? 'context' : null)}
      >
        <ContextMenu.Trigger asChild>
          <Button>Context</Button>
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.Item
            key="preferences"
            onSelect={() => setResult('Context selected')}
          >
            <ContextMenu.ItemTitle>Preferences</ContextMenu.ItemTitle>
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu>
      <Text testID="controlled-menu-result">{opened ? 'Open' : result}</Text>
    </YStack>
  )
}
