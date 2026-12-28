import { useState } from 'react'
import { Button, ContextMenu, Text, YStack } from 'thestralui'

export const summary = 'Attach a shortcut menu to a specific route.'
export const variants =
  'Compose actions with Item, CheckboxItem or RadioItem depending on whether the choice is momentary or persistent.'
export const accessibility =
  'Give keyboard users a button that opens the same menu as a context click. Use short, distinct action names.'

export default function Example() {
  const [open, setOpen] = useState(false)
  const [pinned, setPinned] = useState(false)
  return (
    <YStack gap={12}>
      <ContextMenu open={open} onOpenChange={setOpen}>
        <ContextMenu.Trigger asChild>
          <Button aria-haspopup="menu" aria-expanded={open} onPress={() => setOpen(true)}>
            Cedar loop actions
          </Button>
        </ContextMenu.Trigger>
        <ContextMenu.Portal>
          <ContextMenu.Content
            backgroundColor="background"
            p={8}
            borderWidth={1}
            borderColor="border-color"
          >
            <ContextMenu.Item onSelect={() => setPinned(!pinned)} p={8}>
              <Text>{pinned ? 'Unpin route' : 'Pin route'}</Text>
            </ContextMenu.Item>
          </ContextMenu.Content>
        </ContextMenu.Portal>
      </ContextMenu>
      <Text role="status">{pinned ? 'Route pinned.' : 'Route is available to pin.'}</Text>
    </YStack>
  )
}
