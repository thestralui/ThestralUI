import { useState } from 'react'
import { Button, Dialog, Text, YStack } from 'thestralui'

export function DialogPointerEventsCase() {
  const [presses, setPresses] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  return (
    <YStack gap="3" items="flex-start" padding="4">
      <Button testID="background-button" onPress={() => setPresses((value) => value + 1)}>
        Record a press
      </Button>
      <Text testID="click-count">{presses}</Text>
      <Dialog open={isOpen} onOpenChange={setIsOpen} modal>
        <Dialog.Trigger asChild>
          <Button testID="dialog-trigger">Cover the button</Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay transition="lazy" opacity="0.5 enter:0 exit:0" />
          <Dialog.Content
            width={360}
            padding="4"
            transition="lazy"
            opacity="enter:0 exit:0"
          >
            <Dialog.Title>Pointer capture</Dialog.Title>
            <Dialog.Description>
              Closing this dialog releases the button underneath.
            </Dialog.Description>
            <Dialog.Close asChild>
              <Button testID="dialog-close">Release</Button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </YStack>
  )
}
