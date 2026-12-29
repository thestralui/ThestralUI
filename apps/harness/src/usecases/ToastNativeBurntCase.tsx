import { useRef } from 'react'
import { Toast, toast } from 'thestralui/unstyled'
import { Text, YStack } from 'thestralui'
import { Button } from '../components/Button'

export function ToastNativeBurntCase() {
  const sequence = useRef(0)
  return (
    <Toast native duration={3000} position="top-center">
      <YStack padding="4" gap="3" justify="center" flex={1}>
        <Text fontSize="5">Native toast presets</Text>
        <Button
          testID="burnt-toast-default"
          onPress={() =>
            toast(`Toast #${++sequence.current}`, { description: 'Standard delivery' })
          }
        >
          Show Toast
        </Button>
        <Button
          testID="burnt-toast-success"
          onPress={() =>
            toast.success('Success!', {
              description: 'Saved',
              burntOptions: { preset: 'done', haptic: 'success' },
            })
          }
        >
          Success
        </Button>
        <Button
          testID="burnt-toast-error"
          onPress={() =>
            toast.error('Error', {
              description: 'Save failed',
              burntOptions: { preset: 'error', haptic: 'error' },
            })
          }
        >
          Error
        </Button>
      </YStack>
      <Toast.Viewport>
        <Toast.List />
      </Toast.Viewport>
    </Toast>
  )
}
