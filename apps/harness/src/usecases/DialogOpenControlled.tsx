import { Button, Dialog, Text, YStack } from 'thestralui'

export function DialogOpenControlled() {
  return (
    <Dialog open modal>
      <YStack padding="4">
        <Dialog.Trigger asChild>
          <Button testID="dialog-trigger">Open record</Button>
        </Dialog.Trigger>
      </YStack>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content width={320} padding="4" gap="3">
          <Dialog.Title>Controlled record</Dialog.Title>
          <Dialog.Description>The owner keeps this record open.</Dialog.Description>
          <Text testID="dialog-content">Hiya!</Text>
          <Dialog.Close asChild>
            <Button testID="dialog-close">Request close</Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}
