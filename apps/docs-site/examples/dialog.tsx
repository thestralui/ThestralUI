import { Button, Dialog } from 'thestralui'

export const summary = 'Open a modal route briefing and return to the map.'
export const variants =
  'Use modal for a focused task. Control open and onOpenChange when another action needs to open the dialog.'
export const accessibility =
  'Dialog.Title and Dialog.Description label the window. Keep a visible close button inside it.'

export default function Example() {
  return (
    <Dialog modal>
      <Dialog.Trigger asChild>
        <Button>Read route briefing</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay opacity={0.6} />
        <Dialog.Content gap={12}>
          <Dialog.Title>River crossing</Dialog.Title>
          <Dialog.Description>
            Use the footbridge north of the marker. The downstream ford is closed.
          </Dialog.Description>
          <Dialog.Close asChild>
            <Button>Back to map</Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}
