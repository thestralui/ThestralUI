import { useState } from 'react'
import { Button, Menu, Text, YStack } from 'thestralui'

export const summary =
  'Navigate a portaled actions menu. Menu.Content installs invisible focus guards at the edges of the document.'
export const variants =
  'The guards mount while menu content is present and disappear after its last consumer closes.'
export const accessibility =
  'Use ordinary menu items and a focusable trigger. Press Escape to close the menu and return to the trigger.'

export default function Example() {
  const [unit, setUnit] = useState('kilometers')
  return (
    <YStack gap={12}>
      <Menu>
        <Menu.Trigger asChild>
          <Button>Distance units</Button>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content
            backgroundColor="background"
            p={8}
            borderWidth={1}
            borderColor="border-color"
          >
            <Menu.Item onSelect={() => setUnit('kilometers')} p={8}>
              <Text>Kilometers</Text>
            </Menu.Item>
            <Menu.Item onSelect={() => setUnit('miles')} p={8}>
              <Text>Miles</Text>
            </Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu>
      <Text role="status">Showing {unit}.</Text>
    </YStack>
  )
}
