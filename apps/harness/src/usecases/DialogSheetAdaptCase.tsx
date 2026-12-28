import { useState } from 'react'
import { Adapt, Button, Dialog, Input, Sheet, YStack, styled } from 'thestralui'

const Surface = styled(Dialog.Content, {
  transition: '200ms',
  opacity: '1 enter:0 exit:0',
  scale: 'enter:0.985',
  y: '0 enter:-5px exit:5px',
  x: 'enter:0 exit:0',
  position: 'relative',
  z: 1_000_000,
  bg: 'transparent',
  borderWidth: 0.5,
  borderColor: 'color-3',
  rounded: 16,
  width: '60%',
  minW: 200,
  maxW: 500,
  maxH: 600,
  p: '4',
  backdropFilter: 'blur(25px)',
  shadowRadius: 20,
  shadowOffset: { width: 0, height: 20 },
  shadowColor: 'shadow-3',
  outlineStyle: 'focus:solid',
  outlineWidth: 'focus:2px',
  outlineColor: 'focus:outline-color',
})
const Scrim = styled(Dialog.Overlay, {
  transition: '200ms',
  opacity: '1 enter:0 exit:0',
  backdropFilter: 'blur(3px)',
})

export function DialogSheetAdaptCase() {
  const [open, change] = useState(false)
  return (
    <YStack padding="4" items="center">
      <Button testID="open-dialog" onPress={() => change(true)}>
        Open dialog
      </Button>
      <Dialog modal open={open} onOpenChange={change}>
        <Adapt when="max-md" platform="touch">
          <Sheet
            modal
            transition="medium"
            dismissOnSnapToBottom
            unmountChildrenWhenHidden
            zIndex={200_000}
          >
            <Sheet.Container gap="4" p="4">
              <Sheet.Background />
              <Adapt.Contents />
            </Sheet.Container>
            <Sheet.Overlay
              transition="lazy"
              opacity="0.5 enter:0 exit:0"
              bg="background"
            />
          </Sheet>
        </Adapt>
        <Dialog.Portal z={500_000}>
          <Scrim
            key="overlay"
            bg="shadow-6"
            opacity="enter:0 exit:0"
            transition="quick"
            onPress={() => console.log('Overlay pressed')}
          />
          <Dialog.FocusScope focusOnIdle>
            <Surface key="content" rounded={16} overflow="hidden" p="3">
              <Dialog.Title fontFamily="monospace" text="center" size="5">
                Dialog with Sheet Adapt
              </Dialog.Title>
              <Dialog.Description size="4" color="color-10">
                Edit the value in the active surface.
              </Dialog.Description>
              <Input aria-label="Name" placeholder="Enter your name" />
              <Dialog.Close asChild displayWhenAdapted>
                <Button testID="close-dialog" theme="accent">
                  Close
                </Button>
              </Dialog.Close>
            </Surface>
          </Dialog.FocusScope>
        </Dialog.Portal>
      </Dialog>
    </YStack>
  )
}
