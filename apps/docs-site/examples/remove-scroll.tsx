import { Button, Dialog } from 'thestralui'

export const summary =
  'Open a modal dialog to lock scrolling behind it for the lifetime of the dialog.'
export const variants =
  'On web a modal Dialog enables RemoveScroll while open. Its disableRemoveScroll prop opts out when a parent already owns scroll locking.'
export const accessibility =
  'Provide a dialog title and a reachable close action so keyboard users can return to the page.'

export default function Example() {
  return (
    <Dialog modal>
      <Dialog.Trigger asChild>
        <Button>Open reading notice</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content p="4" gap="2">
          <Dialog.Title>Reading notice</Dialog.Title>
          <Dialog.Description>
            The page stays in place while this notice is open.
          </Dialog.Description>
          <Dialog.Close asChild>
            <Button>Back to page</Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}
