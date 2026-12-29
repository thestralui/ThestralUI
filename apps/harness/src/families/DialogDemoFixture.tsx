import {
  Dialog,
  DialogTrigger,
  DialogPortal,
  DialogPortalFrame,
  DialogOverlay,
  DialogOverlayFrame,
  DialogContent,
  DialogContentFrame,
  DialogTitle,
  DialogDescription,
  DialogClose,
  DialogContext,
  DialogProvider,
  DialogWarningProvider,
} from '@thestralui/ui/components/overlays/dialog/index'
import {
  Dialog as UiDialog,
  DialogTrigger as UiDialogTrigger,
  DialogPortal as UiDialogPortal,
  DialogPortalFrame as UiDialogPortalFrame,
  DialogOverlay as UiDialogOverlay,
  DialogOverlayFrame as UiDialogOverlayFrame,
  DialogContent as UiDialogContent,
  DialogContentFrame as UiDialogContentFrame,
  DialogTitle as UiDialogTitle,
  DialogDescription as UiDialogDescription,
  DialogClose as UiDialogClose,
  DialogContext as UiDialogContext,
  DialogProvider as UiDialogProvider,
  DialogWarningProvider as UiDialogWarningProvider,
} from 'thestralui/unstyled'
import {
  Dialog as BundleDialog,
  DialogTrigger as BundleDialogTrigger,
  DialogPortal as BundleDialogPortal,
  DialogPortalFrame as BundleDialogPortalFrame,
  DialogOverlay as BundleDialogOverlay,
  DialogOverlayFrame as BundleDialogOverlayFrame,
  DialogContent as BundleDialogContent,
  DialogContentFrame as BundleDialogContentFrame,
  DialogTitle as BundleDialogTitle,
  DialogDescription as BundleDialogDescription,
  DialogClose as BundleDialogClose,
  DialogContext as BundleDialogContext,
  DialogProvider as BundleDialogProvider,
  DialogWarningProvider as BundleDialogWarningProvider,
} from 'thestralui'
import { useState } from 'react'
import { Button, Input, Text, YStack } from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Root: Dialog,
    Trigger: DialogTrigger,
    Portal: DialogPortal,
    PortalFrame: DialogPortalFrame,
    Overlay: DialogOverlay,
    OverlayFrame: DialogOverlayFrame,
    Content: DialogContent,
    ContentFrame: DialogContentFrame,
    Title: DialogTitle,
    Description: DialogDescription,
    Close: DialogClose,
    Context: DialogContext,
    Provider: DialogProvider,
    Warnings: DialogWarningProvider,
  },
  {
    label: 'UI',
    Root: UiDialog,
    Trigger: UiDialogTrigger,
    Portal: UiDialogPortal,
    PortalFrame: UiDialogPortalFrame,
    Overlay: UiDialogOverlay,
    OverlayFrame: UiDialogOverlayFrame,
    Content: UiDialogContent,
    ContentFrame: UiDialogContentFrame,
    Title: UiDialogTitle,
    Description: UiDialogDescription,
    Close: UiDialogClose,
    Context: UiDialogContext,
    Provider: UiDialogProvider,
    Warnings: UiDialogWarningProvider,
  },
  {
    label: 'Bundle',
    Root: BundleDialog,
    Trigger: BundleDialogTrigger,
    Portal: BundleDialogPortal,
    PortalFrame: BundleDialogPortalFrame,
    Overlay: BundleDialogOverlay,
    OverlayFrame: BundleDialogOverlayFrame,
    Content: BundleDialogContent,
    ContentFrame: BundleDialogContentFrame,
    Title: BundleDialogTitle,
    Description: BundleDialogDescription,
    Close: BundleDialogClose,
    Context: BundleDialogContext,
    Provider: BundleDialogProvider,
    Warnings: BundleDialogWarningProvider,
  },
]

type Parts = (typeof variants)[number]

export function DialogDemoFixture() {
  return (
    <DemoVariants title="Preview and edit a collection" variants={variants}>
      {(parts) => <CollectionEditor {...parts} />}
    </DemoVariants>
  )
}

function CollectionEditor(parts: Parts) {
  const { Root, Trigger, PortalFrame, OverlayFrame, ContentFrame, Warnings } = parts
  const [name, setName] = useState('Coastal walks')
  const [draft, setDraft] = useState(name)
  return (
    <YStack gap="3">
      <Text>Cover preview</Text>
      <PortalFrame position="relative" height={120} overflow="hidden" borderRadius="4">
        <OverlayFrame backgroundColor="color-5" pointerEvents="none" />
        <ContentFrame backgroundColor="background" p="3" borderRadius="3" bordered>
          <Text>{name}</Text>
        </ContentFrame>
      </PortalFrame>
      <Warnings
        contentName="Collection editor"
        titleName="Collection title"
        docsSlug="dialog"
      >
        <Root
          modal
          onOpenChange={(open) => {
            if (open) setDraft(name)
          }}
        >
          <Trigger asChild>
            <Button>Edit title</Button>
          </Trigger>
          <EditorPortal
            {...parts}
            draft={draft}
            change={setDraft}
            save={() => setName(draft.trim())}
          />
        </Root>
      </Warnings>
    </YStack>
  )
}

// Capture the editor's scope before crossing the portal so the save action
// can still close its owner when a host renders it in a separate tree.
function EditorPortal({
  Context,
  Provider,
  Portal,
  Overlay,
  Content,
  Title,
  Description,
  Close,
  draft,
  change,
  save,
}: Parts & {
  draft: string
  change: (value: string) => void
  save: () => void
}) {
  const dialog = Context.useStyledContext()
  return (
    <Portal>
      <Provider scope={dialog.dialogScope} {...dialog}>
        <Overlay backgroundColor="shadow-color" opacity={0.45} />
        <Content
          backgroundColor="background"
          maxWidth="90%"
          borderRadius="4"
          gap="3"
          p="4"
        >
          <Title>Rename collection</Title>
          <Description>Choose a title for your cover.</Description>
          <Input aria-label="Collection name" value={draft} onChangeText={change} />
          <Close asChild onPress={save}>
            <Button disabled={!draft.trim()}>Save title</Button>
          </Close>
          <Close asChild>
            <Button>Cancel</Button>
          </Close>
        </Content>
      </Provider>
    </Portal>
  )
}
