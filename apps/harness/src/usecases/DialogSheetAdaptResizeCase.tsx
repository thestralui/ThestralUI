import { useState } from 'react'
import { Button, Dialog, Paragraph, ScrollView, Sheet, YStack } from 'thestralui'

export function DialogSheetAdaptResizeCase() {
  const [visible, setVisible] = useState(false)
  return (
    <Dialog modal open={visible} onOpenChange={setVisible}>
      <Dialog.Trigger asChild>
        <Button testID="open-dialog">Open inspection</Button>
      </Dialog.Trigger>
      <Dialog.Adapt when="max-md">
        <Sheet modal dismissOnSnapToBottom>
          <Sheet.Overlay opacity="enter:0 exit:0" transition="lazy" />
          <Sheet.Container testID="dialog-sheet-frame" padding="4">
            <Sheet.Background />
            <Sheet.ScrollView>
              <Dialog.Adapt.Contents />
            </Sheet.ScrollView>
          </Sheet.Container>
        </Sheet>
      </Dialog.Adapt>
      <Dialog.Portal>
        <Dialog.Overlay transition="medium" opacity="enter:0 exit:0" />
        <Dialog.Content
          width="90%"
          maxWidth={500}
          padding="4"
          transition="quick"
          opacity="enter:0 exit:0"
        >
          <Dialog.Title testID="dialog-title">Record inspection</Dialog.Title>
          <Dialog.Description testID="dialog-description">
            Changing the viewport moves this record between surfaces.
          </Dialog.Description>
          <ScrollView>
            <YStack gap="3">
              <Paragraph testID="dialog-content">Inspection record</Paragraph>
              {['Received', 'Reviewed', 'Archived'].map((status, index) => (
                <Paragraph key={status} testID={`extra-content-${index + 1}`}>
                  {status}
                </Paragraph>
              ))}
            </YStack>
          </ScrollView>
          <Dialog.Close asChild displayWhenAdapted>
            <Button testID="close-dialog">Finish inspection</Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}
