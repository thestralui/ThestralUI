import { toast, Toast, useToasts } from 'thestralui/unstyled'
import { useRef } from 'react'
import { Button, Dialog, XStack, YStack } from 'thestralui'

function Notifications() {
  const { toasts } = useToasts()
  return (
    <>
      {toasts.map((entry, index) => (
        <Toast.Item key={entry.id} toast={entry} index={index} testID="toast-item">
          <Toast.Title>
            {typeof entry.title === 'function' ? entry.title() : entry.title}
          </Toast.Title>
          <Toast.Description>
            {typeof entry.description === 'function'
              ? entry.description()
              : entry.description}
          </Toast.Description>
          <Toast.Close testID="toast-close-button" aria-label="Dismiss notification" />
        </Toast.Item>
      ))}
    </>
  )
}

export function ToastAboveDialogCase() {
  const sequence = useRef(0)
  const notify = () =>
    toast(`Toast #${++sequence.current}`, { description: 'Overlay notification' })
  return (
    <Toast position="top-center">
      <Toast.Viewport>
        <Notifications />
      </Toast.Viewport>
      <Dialog modal>
        <YStack padding="3">
          <XStack gap="2">
            <Dialog.Trigger asChild>
              <Button testID="open-dialog">Open Dialog</Button>
            </Dialog.Trigger>
            <Button testID="show-toast" onPress={notify}>
              Show Toast
            </Button>
          </XStack>
          <Dialog.Portal>
            <Dialog.Overlay opacity="0.5 enter:0 exit:0" />
            <Dialog.Content
              testID="dialog-content"
              padding="3"
              gap="3"
              y="enter:-20px exit:10px"
              opacity="enter:0 exit:0"
              scale="enter:0.9 exit:0.95"
            >
              <Dialog.Title>Dialog</Dialog.Title>
              <Dialog.Description>Overlay order sample</Dialog.Description>
              <Button testID="show-toast-from-dialog" onPress={notify}>
                Show Toast From Dialog
              </Button>
              <Dialog.Close asChild>
                <Button testID="close-dialog">Close</Button>
              </Dialog.Close>
            </Dialog.Content>
          </Dialog.Portal>
        </YStack>
      </Dialog>
    </Toast>
  )
}
