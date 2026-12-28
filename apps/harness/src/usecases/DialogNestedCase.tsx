import type { ReactNode } from 'react'
import { Button, Dialog, Paragraph, Sheet, YStack } from 'thestralui'

function Layer({ name, children }: { name: string; children?: ReactNode }) {
  return (
    <Dialog modal>
      <Dialog.Trigger asChild>
        <Button testID={`${name}-dialog-trigger`}>Inspect {name}</Button>
      </Dialog.Trigger>
      <Dialog.Adapt platform="touch" when="max-md">
        <Sheet modal dismissOnSnapToBottom unmountChildrenWhenHidden transition="medium">
          <Sheet.Overlay />
          <Sheet.Container padding="4">
            <Sheet.Background />
            <Dialog.Adapt.Contents />
          </Sheet.Container>
        </Sheet>
      </Dialog.Adapt>
      <Dialog.Portal>
        <Dialog.Overlay transition="quick" opacity="0.5 enter:0 exit:0" />
        <Dialog.Content
          width={380}
          maxWidth="90%"
          padding="4"
          transition="quick"
          opacity="enter:0 exit:0"
        >
          <YStack testID={`${name}-dialog-content`} gap="3">
            <Dialog.Title>Inspection {name}</Dialog.Title>
            <Dialog.Description>
              Each level owns its focus and overlay.
            </Dialog.Description>
            <Paragraph testID={`${name}-dialog-paragraph`}>{name}</Paragraph>
            {children}
            <Dialog.Close asChild displayWhenAdapted>
              <Button testID={`${name}-dialog-close`}>Return</Button>
            </Dialog.Close>
          </YStack>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}

export function DialogNestedCase() {
  return (
    <Layer name="parent">
      <Layer name="nested">
        <Layer name="level-3" />
      </Layer>
    </Layer>
  )
}
