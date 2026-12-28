import { Button, Dialog, Input, Label } from 'thestralui'

export const summary = 'Keep keyboard focus inside a waypoint editor while it is open.'
export const variants =
  'Dialog.FocusScope exposes loop to cycle between controls and trapped to contain focus inside the scope.'
export const accessibility =
  'Tab through the input and close button. Press Escape to return focus to the control that opened the editor.'

export default function Example() {
  return (
    <Dialog>
      <Dialog.Trigger asChild>
        <Button>Open waypoint editor</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay opacity={0.6} />
        <Dialog.FocusScope trapped loop>
          <Dialog.Content gap={8}>
            <Dialog.Title>Waypoint editor</Dialog.Title>
            <Dialog.Description>
              Try moving focus with Tab and Shift+Tab.
            </Dialog.Description>
            <Label htmlFor="waypoint-note">Waypoint note</Label>
            <Input id="waypoint-note" />
            <Dialog.Close asChild>
              <Button>Close editor</Button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.FocusScope>
      </Dialog.Portal>
    </Dialog>
  )
}
