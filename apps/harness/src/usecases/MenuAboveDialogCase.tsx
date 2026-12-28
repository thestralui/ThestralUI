import { useState } from 'react'
import { Button, Dialog, Menu, Paragraph, XStack, YStack } from 'thestralui'

function EditorCommands() {
  return (
    <Menu>
      <Menu.Trigger asChild>
        <Button testID="menu-trigger">Edit entry</Button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          testID="menu-content"
          bg="background"
          minWidth={180}
          padding="2"
          borderWidth={1}
          borderColor="border-color"
        >
          {['Rename', 'Duplicate', 'Archive'].map((label, i) => (
            <Menu.Item key={label} testID={`menu-item-${i + 1}`} textValue={label}>
              <Menu.ItemTitle>{label}</Menu.ItemTitle>
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  )
}

export function MenuAboveDialogCase() {
  const [open, setOpen] = useState(false)
  return (
    <YStack p="4" gap="4">
      <Paragraph>Entry editor</Paragraph>
      <Dialog open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <Button testID="dialog-trigger">Open editor</Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay testID="dialog-overlay" opacity={0.5} />
          <Dialog.Content testID="dialog-content" bordered elevate>
            <YStack gap="3" p="4" minWidth={300}>
              <Dialog.Title>Entry details</Dialog.Title>
              <Dialog.Description>Choose an action for this entry.</Dialog.Description>
              <EditorCommands />
              <XStack justifyContent="flex-end">
                <Dialog.Close asChild>
                  <Button testID="dialog-close">Close editor</Button>
                </Dialog.Close>
              </XStack>
            </YStack>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
      <YStack>
        <Paragraph testID="dialog-status">Dialog: {open ? 'open' : 'closed'}</Paragraph>
      </YStack>
    </YStack>
  )
}
