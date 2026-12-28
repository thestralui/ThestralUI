import { useState } from 'react'
import { Button, Dialog, Text, YStack } from 'thestralui'

export const summary =
  'Measure a visible panel. Dialog uses the core LayoutMeasurementController to suspend measurements while its portal is closed.'
export const variants =
  'The controller takes a disable flag. A public Dialog.Portal manages it from the dialog’s open state.'
export const accessibility =
  'Keep measured dimensions in text and use a named close button to leave the panel.'

export default function Example() {
  const [width, setWidth] = useState(0)
  return (
    <Dialog>
      <Dialog.Trigger asChild>
        <Button>Measure panel</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay opacity={0.6} />
        <Dialog.Content gap={12}>
          <Dialog.Title>Panel measurements</Dialog.Title>
          <Dialog.Description>
            The width updates when the panel changes size.
          </Dialog.Description>
          <YStack
            onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))}
          >
            <Text>Content width: {width} px</Text>
          </YStack>
          <Dialog.Close asChild>
            <Button>Close measurements</Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}
