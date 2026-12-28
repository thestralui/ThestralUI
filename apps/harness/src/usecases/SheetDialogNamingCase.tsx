import { useState } from 'react'
import { Adapt, Button, Dialog, Sheet, YStack } from 'thestralui'

export function SheetDialogNamingCase() {
  const [visible, changeVisibility] = useState(false)
  const actions = (
    <YStack padding="2">
      <Button testID="close-dialog" onPress={() => changeVisibility(false)}>
        Close settings
      </Button>
    </YStack>
  )
  return (
    <YStack padding="3">
      <Button testID="open-dialog" onPress={() => changeVisibility(true)}>
        Open settings
      </Button>
      <Dialog open={visible} onOpenChange={changeVisibility} modal>
        <Adapt when="max-md">
          <Sheet aria-label="Trip settings sheet" modal dismissOnSnapToBottom>
            <Sheet.Overlay />
            <Sheet.Container padding="3">
              <Sheet.Background />
              <Adapt.Contents />
            </Sheet.Container>
          </Sheet>
        </Adapt>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content aria-label="Trip settings dialog">{actions}</Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </YStack>
  )
}
