import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  AlertDialogAction,
  AlertDialogDestructive,
} from '@thestralui/ui/components/overlays/alert-dialog/index'
import {
  AlertDialog as UiAlertDialog,
  AlertDialogTrigger as UiAlertDialogTrigger,
  AlertDialogPortal as UiAlertDialogPortal,
  AlertDialogOverlay as UiAlertDialogOverlay,
  AlertDialogContent as UiAlertDialogContent,
  AlertDialogTitle as UiAlertDialogTitle,
  AlertDialogDescription as UiAlertDialogDescription,
  AlertDialogCancel as UiAlertDialogCancel,
  AlertDialogAction as UiAlertDialogAction,
  AlertDialogDestructive as UiAlertDialogDestructive,
} from 'thestralui/unstyled'
import {
  AlertDialog as BundleAlertDialog,
  AlertDialogTrigger as BundleAlertDialogTrigger,
  AlertDialogPortal as BundleAlertDialogPortal,
  AlertDialogOverlay as BundleAlertDialogOverlay,
  AlertDialogContent as BundleAlertDialogContent,
  AlertDialogTitle as BundleAlertDialogTitle,
  AlertDialogDescription as BundleAlertDialogDescription,
  AlertDialogCancel as BundleAlertDialogCancel,
  AlertDialogAction as BundleAlertDialogAction,
  AlertDialogDestructive as BundleAlertDialogDestructive,
} from 'thestralui'
import { useState } from 'react'
import { Button, Text, YStack } from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Root: AlertDialog,
    Trigger: AlertDialogTrigger,
    Portal: AlertDialogPortal,
    Overlay: AlertDialogOverlay,
    Content: AlertDialogContent,
    Title: AlertDialogTitle,
    Description: AlertDialogDescription,
    Cancel: AlertDialogCancel,
    Action: AlertDialogAction,
    Destructive: AlertDialogDestructive,
  },
  {
    label: 'UI',
    Root: UiAlertDialog,
    Trigger: UiAlertDialogTrigger,
    Portal: UiAlertDialogPortal,
    Overlay: UiAlertDialogOverlay,
    Content: UiAlertDialogContent,
    Title: UiAlertDialogTitle,
    Description: UiAlertDialogDescription,
    Cancel: UiAlertDialogCancel,
    Action: UiAlertDialogAction,
    Destructive: UiAlertDialogDestructive,
  },
  {
    label: 'Bundle',
    Root: BundleAlertDialog,
    Trigger: BundleAlertDialogTrigger,
    Portal: BundleAlertDialogPortal,
    Overlay: BundleAlertDialogOverlay,
    Content: BundleAlertDialogContent,
    Title: BundleAlertDialogTitle,
    Description: BundleAlertDialogDescription,
    Cancel: BundleAlertDialogCancel,
    Action: BundleAlertDialogAction,
    Destructive: BundleAlertDialogDestructive,
  },
]

type Parts = (typeof variants)[number]

export function AlertDialogDemoFixture() {
  return (
    <DemoVariants title="Close an unsaved draft" variants={variants}>
      {(parts) => <DraftWarning {...parts} />}
    </DemoVariants>
  )
}

function DraftWarning({
  Root,
  Trigger,
  Portal,
  Overlay,
  Content,
  Title,
  Description,
  Cancel,
  Action,
  Destructive,
}: Parts) {
  const [status, setStatus] = useState('Editing draft')
  return (
    <YStack gap="2">
      <Text>{status}</Text>
      <Root>
        <Trigger asChild>
          <Button>Close draft</Button>
        </Trigger>
        <Portal>
          <Overlay backgroundColor="shadow-color" opacity={0.45} />
          <Content
            gap="3"
            p="4"
            maxWidth="90%"
            backgroundColor="background"
            borderRadius="4"
          >
            <Title>Save changes?</Title>
            <Description>Discarding this draft removes your unsaved edits.</Description>
            <Action asChild onPress={() => setStatus('Draft saved')}>
              <Button>Save draft</Button>
            </Action>
            <Destructive asChild onPress={() => setStatus('Draft discarded')}>
              <Button>Discard draft</Button>
            </Destructive>
            <Cancel asChild onPress={() => setStatus('Editing draft')}>
              <Button>Keep editing</Button>
            </Cancel>
          </Content>
        </Portal>
      </Root>
    </YStack>
  )
}
