import { Button, Input, Sheet } from 'thestralui'
import { useState } from 'react'

export function SheetFixture() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onPress={() => setOpen(true)}>Open</Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        modal
        snapPoints={[55]}
        dismissOnSnapToBottom
      >
        <Sheet.Overlay />
        <Sheet.Handle />
        <Sheet.Container p="4" gap="2">
          <Sheet.Background />
          <Input aria-label="Sheet value" />
          <Button onPress={() => setOpen(false)}>Close</Button>
        </Sheet.Container>
      </Sheet>
    </>
  )
}
