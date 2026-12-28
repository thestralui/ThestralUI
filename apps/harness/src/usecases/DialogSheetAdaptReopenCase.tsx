import { useEffect, useState } from 'react'
import { Button, Dialog, Paragraph, Sheet, YStack } from 'thestralui'

const controls = globalThis as typeof globalThis & {
  __dialogSetOpen?: (open: boolean) => void
}

export function DialogSheetAdaptReopenCase() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    controls.__dialogSetOpen = setOpen
    return () => {
      delete controls.__dialogSetOpen
    }
  }, [])
  return (
    <Dialog open={open} onOpenChange={setOpen} modal>
      <Dialog.Trigger asChild>
        <Button testID="open-dialog">Inspect motion</Button>
      </Dialog.Trigger>
      <Dialog.Adapt when="max-md">
        <Sheet
          modal
          snapPointsMode="fit"
          unmountChildrenWhenHidden
          dismissOnSnapToBottom
          transition="medium"
        >
          <Sheet.Overlay
            bg="shadow-6"
            opacity="enter:0 exit:0"
            onPress={() => setOpen(false)}
          />
          <Sheet.Container testID="sheet-frame" padding="4">
            <Sheet.Background />
            <Dialog.Adapt.Contents />
          </Sheet.Container>
        </Sheet>
      </Dialog.Adapt>
      <Dialog.Portal>
        <Dialog.Overlay onPress={() => setOpen(false)} />
        <Dialog.Content>
          <YStack gap="3">
            <Dialog.Title>Interrupted sheet motion</Dialog.Title>
            <Dialog.Description>
              The sheet measures this content again when reopened.
            </Dialog.Description>
            <Paragraph testID="dialog-content-marker">reopen-content-marker</Paragraph>
            <Dialog.Close asChild displayWhenAdapted>
              <Button testID="close-dialog">Finish</Button>
            </Dialog.Close>
          </YStack>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}
