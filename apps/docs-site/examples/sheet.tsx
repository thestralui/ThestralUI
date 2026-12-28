import { useState } from 'react'
import { Button, Sheet, Text, YStack } from 'thestralui'

export const summary = 'Present a short packing list in a dismissible sheet.'
export const variants =
  'Use snapPointsMode="fit" for content height, or configure snapPoints for multiple resting positions.'
export const accessibility =
  'Label the modal sheet and provide a close button as an alternative to a drag gesture.'

export default function Example() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onPress={() => setOpen(true)}>Packing list</Button>
      <Sheet
        modal
        open={open}
        onOpenChange={setOpen}
        snapPointsMode="fit"
        aria-label="Packing list"
      >
        <Sheet.Overlay />
        <Sheet.Handle />
        <Sheet.Container>
          <Sheet.Background />
          <YStack gap="3" p="4">
            <Text>Bring a notebook, pencil and lunch.</Text>
            <Button onPress={() => setOpen(false)}>Close list</Button>
          </YStack>
        </Sheet.Container>
      </Sheet>
    </>
  )
}
