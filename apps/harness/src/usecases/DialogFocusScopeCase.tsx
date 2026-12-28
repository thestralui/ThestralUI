import type { ReactNode } from 'react'
import { Button, Dialog, Input, Label, XStack, YStack } from 'thestralui'

function FocusPanel({ name, children }: { name: string; children: ReactNode }) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay key="scrim" transition="quick" opacity="0.5 enter:0 exit:0" />
      <Dialog.Content
        key="panel"
        y="0px enter:-12px exit:12px"
        scale="1 enter:0.96 exit:0.96"
        width={420}
        maxWidth="90%"
        padding="4"
        transition="quick"
        opacity="1 enter:0 exit:0"
      >
        <YStack testID={`${name}-dialog-content`} gap="2">
          <Dialog.Title>{name} focus scope</Dialog.Title>
          <Dialog.Description>
            Use the keyboard to visit the controls in order.
          </Dialog.Description>
          {children}
        </YStack>
      </Dialog.Content>
    </Dialog.Portal>
  )
}

function RecordFields({ scope }: { scope: string }) {
  return (
    <>
      <YStack render="form" gap="2">
        {(['first', 'second', 'email'] as const).map((field) => (
          <YStack key={field}>
            <Label htmlFor={`${scope}-${field}`}>{field}</Label>
            <Input
              id={`${scope}-${field}`}
              aria-label={field}
              testID={`${field}-input`}
              keyboardType={field === 'email' ? 'email-address' : 'default'}
            />
          </YStack>
        ))}
        <label>
          Country
          <select aria-label="Country" data-testid="country-select">
            <option>Canada</option>
            <option>India</option>
          </select>
        </label>
        <label>
          Comments
          <textarea aria-label="Comments" data-testid="comments-textarea" />
        </label>
        <label>
          <input aria-label="Accept terms" data-testid="terms-checkbox" type="checkbox" />{' '}
          Accept terms
        </label>
      </YStack>
      <XStack gap="2">
        <Dialog.Close asChild>
          <Button testID="cancel-button">Cancel</Button>
        </Dialog.Close>
        <Button testID="save-button">Save</Button>
      </XStack>
    </>
  )
}

export function DialogFocusScopeCase() {
  return (
    <YStack gap="3" padding="4">
      {(['modal', 'non-modal'] as const).map((scope) => (
        <Dialog key={scope} modal={scope === 'modal'}>
          <Dialog.Trigger asChild>
            <Button testID={`${scope}-dialog-trigger`}>Open {scope}</Button>
          </Dialog.Trigger>
          <FocusPanel name={scope}>
            <RecordFields scope={scope} />
          </FocusPanel>
        </Dialog>
      ))}
      <Dialog modal>
        <Dialog.Trigger asChild>
          <Button testID="parent-dialog-trigger">Open parent</Button>
        </Dialog.Trigger>
        <FocusPanel name="parent">
          <Label htmlFor="parent-input">Parent record</Label>
          <Input id="parent-input" aria-label="Parent record" />
          <Dialog modal>
            <Dialog.Trigger asChild>
              <Button testID="nested-dialog-trigger">Open child</Button>
            </Dialog.Trigger>
            <FocusPanel name="nested">
              <Label htmlFor="nested-input">Child record</Label>
              <Input testID="nested-input" id="nested-input" aria-label="Child record" />
              <Dialog.Close asChild>
                <Button testID="nested-close-button">Close child</Button>
              </Dialog.Close>
            </FocusPanel>
          </Dialog>
          <Dialog.Close asChild>
            <Button testID="parent-close-button">Close parent</Button>
          </Dialog.Close>
        </FocusPanel>
      </Dialog>
    </YStack>
  )
}
