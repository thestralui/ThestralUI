import { Button, Dialog, Input, Label, Sheet, YStack } from 'thestralui'

type ScopeName = 'plain' | 'a' | 'b'

function RecordPanel({ name, adapt }: { name: ScopeName; adapt: boolean }) {
  return (
    <>
      {adapt && (
        <Dialog.Adapt when>
          <Sheet modal dismissOnSnapToBottom transition="medium">
            <Sheet.Overlay id={`${name}-sheet-overlay`} />
            <Sheet.Container testID={`${name}-sheet-contents`} padding="4">
              <Sheet.Background />
              <Dialog.Adapt.Contents />
            </Sheet.Container>
          </Sheet>
        </Dialog.Adapt>
      )}
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content padding="4" width={360} maxWidth="90%">
          <YStack testID={`${name}-dialog-content`} gap="3">
            <Dialog.Title>{name} record</Dialog.Title>
            <Dialog.Description>
              Only this scope responds to its trigger.
            </Dialog.Description>
            <Label htmlFor={`name-${name}`}>Record name</Label>
            <Input id={`name-${name}`} aria-label="Record name" />
            <Dialog.Close asChild>
              <Button testID={`${name}-dialog-close`}>Close record</Button>
            </Dialog.Close>
            <Button testID="dialog-save">Save record</Button>
          </YStack>
        </Dialog.Content>
      </Dialog.Portal>
    </>
  )
}

export function DialogScopedCase() {
  const adapt =
    typeof location !== 'undefined' &&
    new URLSearchParams(location.search).get('adapt') === 'true'
  return (
    <YStack padding="4" gap="3">
      <Dialog modal>
        <Dialog.Trigger asChild>
          <Button testID="plain-trigger">Default scope</Button>
        </Dialog.Trigger>
        <RecordPanel name="plain" adapt={adapt} />
      </Dialog>
      <Dialog modal scope="DialogA">
        <RecordPanel name="a" adapt={adapt} />
        <Dialog modal scope="DialogB">
          <RecordPanel name="b" adapt={adapt} />
          <Dialog.Trigger scope="DialogA" asChild>
            <Button testID="a-trigger">First explicit scope</Button>
          </Dialog.Trigger>
          <Dialog.Trigger scope="DialogB" asChild>
            <Button testID="b-trigger">Second explicit scope</Button>
          </Dialog.Trigger>
        </Dialog>
      </Dialog>
    </YStack>
  )
}
