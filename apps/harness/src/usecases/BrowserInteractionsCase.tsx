import { useState } from 'react'
import {
  Anchor,
  Button,
  Dialog,
  Input,
  Paragraph,
  Popover,
  ScrollView,
  Sheet,
  Spinner,
  YStack,
} from 'thestralui'
import { Toast, toast } from 'thestralui/unstyled'

export function BrowserInteractionsCase() {
  const scenario = new URLSearchParams(location.search).get('scenario')
  const [dimmed, setDimmed] = useState(false)
  const [position, setPosition] = useState(0)
  const motion = {
    transition: '1000ms',
    opacity: dimmed ? 0.4 : 1,
    testID: 'motion-target',
  } as const
  const dim = <Button onPress={() => setDimmed(true)}>Dim panel</Button>
  switch (scenario) {
    case 'Dialog':
    case 'theme':
      return (
        <Dialog>
          <Dialog.Trigger asChild>
            <Button>Open editor</Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Content {...motion} bg="background" aria-describedby={undefined}>
              <Dialog.Title>Draft editor</Dialog.Title>
              <Input aria-label="Draft" />
              <ScrollView testID="draft-scroll" height={72} flexGrow={0}>
                <Paragraph height={400}>Draft notes</Paragraph>
              </ScrollView>
              {dim}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      )
    case 'Popover':
      return (
        <Popover>
          <Popover.Trigger asChild>
            <Button>Open panel</Button>
          </Popover.Trigger>
          <Popover.Content {...motion} aria-label="Preferences">
            {dim}
          </Popover.Content>
        </Popover>
      )
    case 'Sheet':
      return (
        <Sheet
          open
          position={position}
          onPositionChange={setPosition}
          snapPoints={[50, 25]}
        >
          <Sheet.Container testID="sheet-panel">
            <Button onPress={() => setPosition(1)}>Snap to quarter height</Button>
          </Sheet.Container>
        </Sheet>
      )
    case 'Toast':
      return (
        <Toast duration={Infinity}>
          <Toast.Viewport label="Audit notifications">
            <Toast.List
              renderItem={({ toast: item, index }) => (
                <Toast.Item toast={item} index={index} {...motion}>
                  <Toast.Title>{String(item.title)}</Toast.Title>
                  {dim}
                </Toast.Item>
              )}
            />
          </Toast.Viewport>
          <Button onPress={() => toast.info('Draft saved', { id: 'draft' })}>
            Save draft
          </Button>
          <Button onPress={() => toast.error('Save failed', { id: 'draft' })}>
            Fail save
          </Button>
          <Button onPress={() => toast.dismiss('draft')}>Dismiss message</Button>
        </Toast>
      )
    case 'Spinner':
      return <Spinner aria-label="Loading editor" />
    default:
      return (
        <YStack gap="3" padding="3">
          <Paragraph>Copy the draft title</Paragraph>
          <Button>Save draft</Button>
          <Input aria-label="Paste title" />
          <Anchor href="#notes">Review notes</Anchor>
          <Anchor href="#notes" target="_blank" rel="noopener">
            Notes in a new tab
          </Anchor>
          <Anchor href="data:text/plain,draft" {...{ download: 'draft.txt' }}>
            Download draft
          </Anchor>
          <ScrollView height={80} flexGrow={0} testID="draft-scroll">
            <Paragraph id="notes" height={400}>
              Scrollable notes
            </Paragraph>
          </ScrollView>
        </YStack>
      )
  }
}
