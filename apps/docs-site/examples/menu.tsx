import { useState } from 'react'
import { Button, Menu, Text, YStack } from 'thestralui'

export const summary = 'Choose an action from a menu attached to a button.'
export const variants =
  'Use Item for commands, CheckboxItem for independent settings, or RadioItem for mutually exclusive choices.'
export const accessibility =
  'Name each command with ItemTitle. Use the arrow keys to move between commands and Escape to return to the trigger.'

export default function Example() {
  const [order, setOrder] = useState('Newest first')
  return (
    <YStack gap="2">
      <Menu>
        <Menu.Trigger asChild>
          <Button>Sort entries</Button>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content backgroundColor="background" p="2" rounded="md">
            {['Newest first', 'Oldest first'].map((choice) => (
              <Menu.Item key={choice} onSelect={() => setOrder(choice)} p="2">
                <Menu.ItemTitle>{choice}</Menu.ItemTitle>
              </Menu.Item>
            ))}
          </Menu.Content>
        </Menu.Portal>
      </Menu>
      <Text role="status">{order}</Text>
    </YStack>
  )
}
