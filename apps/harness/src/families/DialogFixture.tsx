import { Button, Dialog, Input, Label } from 'thestralui'

export function DialogFixture() {
  return (
    <Dialog modal>
      <Dialog.Trigger asChild>
        <Button>Show Dialog</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content>
          <Dialog.Title>Record settings</Dialog.Title>
          <Dialog.Description>Edit the record name.</Dialog.Description>
          <Label htmlFor="record-name">Name</Label>
          <Input id="record-name" />
          <Dialog.Close asChild>
            <Button>Done</Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}
