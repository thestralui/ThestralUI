import { Button, Dialog, Paragraph, Theme, YStack } from 'thestralui'

export function DialogForceClassNameThemeCase() {
  return (
    <Dialog modal>
      <Dialog.Trigger asChild>
        <Button testID="open-dialog">Inspect theme</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content padding="4">
          <Dialog.Title>Inherited theme</Dialog.Title>
          <Dialog.Description>
            Inspect the foreground inside the theme boundary.
          </Dialog.Description>
          <Theme forceClassName>
            <YStack>
              <Paragraph testID="dialog-content">Theme sample</Paragraph>
            </YStack>
          </Theme>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}
