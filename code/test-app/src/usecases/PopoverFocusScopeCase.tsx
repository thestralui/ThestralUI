import { type ReactNode } from 'react'
import { Input, Label, Popover, TextArea, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'

const motion = {
  preset: 'quick',
  opacity: { preset: 'quick', spring: { overshootClamping: true } },
} as const

function Layer({
  name,
  trap,
  children,
  arrow,
}: {
  name: string
  trap?: boolean
  children: ReactNode
  arrow?: boolean
}) {
  return (
    <Popover>
      <Popover.Trigger asChild>
        <Button testID={name + '-popover-trigger'}>Open {name} layer</Button>
      </Popover.Trigger>
      <Popover.Content
        trapFocus={trap}
        transition={motion}
        y="enter:-10px exit:-10px"
        opacity="enter:0 exit:0"
        bg="background"
        boxShadow="0 4px 12px shadow-color"
      >
        {children}
        {arrow && <Popover.Arrow />}
      </Popover.Content>
    </Popover>
  )
}

function Close({ id }: { id: string }) {
  return (
    <Popover.Close asChild>
      <Button testID={id}>Close</Button>
    </Popover.Close>
  )
}

export function PopoverFocusScopeCase() {
  return (
    <YStack padding="4" gap="4">
      <Layer name="basic">
        <YStack testID="basic-popover-content" padding="4" gap="3">
          <Label htmlFor="record-name">Name</Label>
          <Input id="record-name" testID="popover-name-input" autoComplete="name" />
          <Label htmlFor="contact-email">Email</Label>
          <Input id="contact-email" testID="popover-email-input" autoComplete="email" />
          <Label htmlFor="record-notes">Notes</Label>
          <TextArea id="record-notes" testID="popover-notes-textarea" />
          <XStack justify="flex-end" gap="3">
            <Close id="popover-cancel-button" />
            <Button testID="popover-save-button">Save</Button>
          </XStack>
        </YStack>
      </Layer>

      <Layer name="trapped" trap>
        <YStack testID="trapped-popover-content" padding="4" gap="3">
          <Input aria-label="Trapped value" testID="trapped-input" />
          <Close id="trapped-close-button" />
        </YStack>
      </Layer>

      <Layer name="no-trap" trap={false}>
        <YStack testID="no-trap-popover-content" padding="4" gap="3">
          <Label htmlFor="untrapped">Value</Label>
          <Input id="untrapped" testID="no-trap-input" />
          <Close id="no-trap-close-button" />
        </YStack>
      </Layer>

      <Layer name="parent">
        <YStack testID="parent-popover-content" padding="4" gap="3">
          <Label htmlFor="parent-value">Parent value</Label>
          <Input id="parent-value" testID="parent-popover-input" />
          <Layer name="nested" arrow>
            <YStack testID="nested-popover-content" padding="3" gap="3">
              <Input aria-label="Nested value" testID="nested-popover-input" />
              <Close id="nested-popover-close" />
            </YStack>
          </Layer>
          <Close id="parent-popover-close" />
        </YStack>
      </Layer>

      <Button testID="focus-return-before">Previous</Button>
      <Popover disableFocus={false}>
        <Popover.Trigger asChild>
          <Button testID="focus-return-trigger">Focus layer</Button>
        </Popover.Trigger>
        <Popover.Content
          trapFocus={false}
          onOpenAutoFocus={(event) => event.cancel()}
          onCloseAutoFocus={(event) => event.cancel()}
        >
          <YStack testID="focus-return-content">Keyboard layer</YStack>
        </Popover.Content>
      </Popover>
      <Button testID="focus-return-after">Next</Button>
      <Popover disableFocus={false}>
        <Popover.Trigger asChild>
          <Button testID="focus-restore-trigger">Restore focus</Button>
        </Popover.Trigger>
        <Popover.Content>
          <Button testID="focus-restore-action">Action</Button>
        </Popover.Content>
      </Popover>
    </YStack>
  )
}
