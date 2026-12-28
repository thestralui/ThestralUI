import { useState } from 'react'
import { Button, Text, Toast, toast, type ToastPosition, YStack } from 'thestralui'

export function ToastFixture() {
  const [position, setPosition] = useState<ToastPosition>('bottom-center')
  const notify = (position: ToastPosition) => {
    setPosition(position)
    toast('Record updated')
  }
  return (
    <Toast position={position} duration={4000}>
      <Toast.Viewport>
        <Toast.List
          renderItem={({ toast: item, index }) => (
            <Toast.Item testID="toast-item" toast={item} index={index}>
              <Text>Record updated</Text>
            </Toast.Item>
          )}
        />
      </Toast.Viewport>
      <YStack gap="3">
        <Button testID="toast-show-button" onPress={() => notify('bottom-center')}>
          Notify
        </Button>
        <Button testID="toast-top-right-button" onPress={() => notify('top-right')}>
          Notify at top
        </Button>
      </YStack>
    </Toast>
  )
}
