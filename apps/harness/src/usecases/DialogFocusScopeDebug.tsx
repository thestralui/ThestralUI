import { useState } from 'react'
import { Button, Dialog, Input, Text, YStack } from 'thestralui'

export function DialogFocusScopeDebug() {
  const [lastField, recordFocus] = useState('None')
  return (
    <YStack padding="3" gap="2">
      <Text>Last focused field: {lastField}</Text>
      <Dialog modal>
        <Dialog.Trigger asChild>
          <Button>Trace focus</Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content padding="4" gap="2">
            <Dialog.Title>Focus trace</Dialog.Title>
            <Dialog.Description>
              Tab between the fields to record focus transitions.
            </Dialog.Description>
            <Input
              id="test-input-1"
              aria-label="Source"
              onFocus={() => recordFocus('Source')}
            />
            <Input
              id="test-input-2"
              aria-label="Destination"
              onFocus={() => recordFocus('Destination')}
            />
            <Dialog.Close asChild>
              <Button>Close trace</Button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </YStack>
  )
}
