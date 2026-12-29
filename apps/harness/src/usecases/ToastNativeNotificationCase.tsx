import { useRef, useState } from 'react'
import { requestNotificationPermission, Toast, toast } from 'thestralui/unstyled'
import { Button, Text, YStack } from 'thestralui'

const permission = () =>
  typeof Notification === 'undefined' ? 'unsupported' : Notification.permission

export function ToastNativeNotificationCase() {
  const [status, setStatus] = useState(permission)
  const sequence = useRef(0)
  return (
    <Toast native duration={5000} position="top-right">
      <YStack padding="4" gap="3" maxWidth={420}>
        <Text fontSize="5">Browser notification delivery</Text>
        <Text>Permission: {status}</Text>
        <Button
          testID="request-permission"
          onPress={async () => {
            await requestNotificationPermission()
            setStatus(permission())
          }}
        >
          {status === 'granted' ? 'Permission Granted' : 'Request Permission'}
        </Button>
        <Button
          testID="show-native-toast"
          onPress={() =>
            toast(`Native toast #${++sequence.current}`, {
              description: 'Notification delivery sample.',
            })
          }
        >
          Show Toast
        </Button>
        <Button
          testID="show-native-toast-success"
          onPress={() =>
            toast.success('Upload complete', { description: 'Attachment received.' })
          }
        >
          Show Success Toast
        </Button>
        <Button
          testID="show-native-toast-error"
          onPress={() =>
            toast.error('Connection lost', { description: 'Attachment unavailable.' })
          }
        >
          Show Error Toast
        </Button>
      </YStack>
      <Toast.Viewport>
        <Toast.List />
      </Toast.Viewport>
    </Toast>
  )
}
