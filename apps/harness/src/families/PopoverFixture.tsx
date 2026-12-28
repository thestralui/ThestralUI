import { Button, Input, Label, Popover } from 'thestralui'

export function PopoverFixture() {
  return (
    <Popover placement="bottom">
      <Popover.Trigger asChild>
        <Button>Open editor</Button>
      </Popover.Trigger>
      <Popover.Content gap="2">
        <Popover.Arrow />
        <Label htmlFor="popover-note">Note</Label>
        <Input id="popover-note" />
        <Popover.Close asChild>
          <Button>Submit</Button>
        </Popover.Close>
      </Popover.Content>
    </Popover>
  )
}
