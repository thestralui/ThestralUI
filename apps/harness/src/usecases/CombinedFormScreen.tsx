import { toast } from 'thestralui/unstyled'
import { useState } from 'react'
import {
  Button,
  Dialog,
  Form,
  Paragraph,
  Select,
  Sheet,
  SizableText,
  Switch,
  Tabs,
  Toast,
  YStack,
} from 'thestralui'

export function CombinedFormScreen({
  reviewTitle = 'Save notification settings?',
}: {
  reviewTitle?: string
} = {}) {
  const [frequency, setFrequency] = useState('Daily')
  const [enabled, setEnabled] = useState(false)
  const [review, setReview] = useState(false)
  const [details, setDetails] = useState(false)
  const [saved, setSaved] = useState('Digest off')
  const draft = enabled ? `${frequency} digest` : 'Digest off'

  return (
    <Toast toasterId="settings">
      <YStack padding="3" gap="3">
        <Tabs defaultValue="account">
          <Tabs.List aria-label="Settings">
            <Tabs.Tab value="account" testID="account-tab">
              <SizableText>Account</SizableText>
            </Tabs.Tab>
            <Tabs.Tab value="notifications" testID="notifications-tab">
              <SizableText>Notifications</SizableText>
            </Tabs.Tab>
          </Tabs.List>
          <Tabs.Content value="account">
            <Button testID="saved-details" onPress={() => setDetails(true)}>
              View saved preferences
            </Button>
          </Tabs.Content>
          <Tabs.Content value="notifications">
            <Form gap="3" onSubmit={() => setReview(true)}>
              <Paragraph>Email digest</Paragraph>
              <Switch
                aria-label="Email digest"
                testID="digest"
                checked={enabled}
                onCheckedChange={setEnabled}
              >
                <Switch.Thumb />
              </Switch>
              <Select value={frequency} onValueChange={setFrequency}>
                <Select.Trigger aria-label="Delivery frequency" testID="frequency">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Viewport>
                    <Select.Group>
                      {['Daily', 'Weekly'].map((name) => (
                        <Select.Item key={name} value={name} testID={`frequency-${name}`}>
                          <Select.ItemText>{name}</Select.ItemText>
                        </Select.Item>
                      ))}
                    </Select.Group>
                  </Select.Viewport>
                </Select.Content>
              </Select>
              <Form.Trigger asChild>
                <Button testID="review">Review changes</Button>
              </Form.Trigger>
            </Form>
          </Tabs.Content>
        </Tabs>
        <Dialog open={review} onOpenChange={setReview}>
          <Dialog.Portal>
            <Dialog.Overlay />
            <Dialog.Content testID="review-dialog">
              <Dialog.Title>{reviewTitle}</Dialog.Title>
              <Dialog.Description>{draft}</Dialog.Description>
              <Button
                testID="confirm"
                onPress={() => {
                  setSaved(draft)
                  setReview(false)
                  toast('Preferences saved', { toasterId: 'settings' })
                }}
              >
                Confirm
              </Button>
              <Dialog.Close asChild aria-label="Keep editing">
                <Button testID="cancel">Keep editing</Button>
              </Dialog.Close>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
        <Sheet modal open={details} onOpenChange={setDetails} unmountChildrenWhenHidden>
          <Sheet.Overlay />
          <Sheet.Container padding="3" testID="saved-preferences-sheet">
            <Sheet.Background />
            <Paragraph>{saved}</Paragraph>
            <Button testID="close-details" onPress={() => setDetails(false)}>
              Close preferences
            </Button>
          </Sheet.Container>
        </Sheet>
        <Toast.Viewport>
          <Toast.List />
        </Toast.Viewport>
      </YStack>
    </Toast>
  )
}
