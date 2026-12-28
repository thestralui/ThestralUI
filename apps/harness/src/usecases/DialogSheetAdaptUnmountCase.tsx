import { useEffect, useState } from 'react'
import { Button, Dialog, Paragraph, Sheet, YStack, styled } from 'thestralui'

const Backdrop = styled(Dialog.Overlay, {
  bg: 'shadow-6',
  position: 'absolute',
  inset: 0,
  transition: 'quick',
  opacity: '1 enter:0 exit:0',
})
const Panel = styled(Dialog.Content, {
  transition: 'quick',
  position: 'relative',
  zIndex: 1_000_000,
  width: '90%',
  maxWidth: 550,
  minHeight: 400,
  minWidth: 400,
  overflow: 'hidden',
  padding: '4',
  bg: 'background',
  borderRadius: 16,
  borderWidth: 0.5,
  borderColor: 'color-5',
  y: '0 enter:-5px exit:5px',
  scale: 'enter:0.985',
  opacity: '1 enter:0 exit:0',
})
export function DialogSheetAdaptUnmountCase() {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  useEffect(() => {
    const harness = window as Window & { __dialogSetOpen?: (value: boolean) => void }
    harness.__dialogSetOpen = setOpen
    return () => {
      delete harness.__dialogSetOpen
    }
  }, [])
  return (
    <YStack padding="4" items="center">
      <Button testID="open-dialog" onPress={() => setOpen(true)}>
        Open dialog
      </Button>
      <Dialog modal open={open} onOpenChange={setOpen}>
        <Dialog.Adapt when="max-md">
          <Sheet
            transition="medium"
            modal
            zIndex={250_000}
            snapPointsMode="fit"
            dismissOnSnapToBottom
          >
            <Sheet.Overlay bg="shadow-6" onPress={close} opacity="enter:0 exit:0" />
            <Sheet.Handle bg="color-5" />
            <Sheet.Container testID="sheet-frame" gap="4" p="4">
              <Sheet.Background
                borderRadius="6"
                borderBottomRightRadius={0}
                borderBottomLeftRadius={0}
                bg="background"
              />
              <Sheet.ScrollView>
                <Dialog.Adapt.Contents />
              </Sheet.ScrollView>
            </Sheet.Container>
          </Sheet>
        </Dialog.Adapt>
        <Dialog.Portal>
          <Backdrop
            key="overlay"
            onPress={(event) => {
              close()
              event.stopPropagation?.()
              event.preventDefault?.()
            }}
          />
          <Panel key="content">
            <YStack gap="3">
              <Dialog.Title size="6">Sheet dismissal</Dialog.Title>
              <Dialog.Description>
                Watch the content while the sheet closes.
              </Dialog.Description>
              <Paragraph testID="dialog-content-marker">
                unique-content-marker-3pc
              </Paragraph>
              <Dialog.Close asChild displayWhenAdapted>
                <Button testID="close-dialog">Close</Button>
              </Dialog.Close>
            </YStack>
          </Panel>
        </Dialog.Portal>
      </Dialog>
    </YStack>
  )
}
