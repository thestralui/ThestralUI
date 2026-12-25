import { isWeb } from '@thestralui/constants'
import { useState } from 'react'
import {
  Button,
  Dialog,
  ListItem,
  Sheet,
  Text,
  Toast,
  toast,
  XStack,
  YStack,
} from 'thestralui'

const compact = { width: 64, height: 16, minHeight: 0, padding: 0 } as const

export function PressPartsCase() {
  const [result, setResult] = useState('')
  const [sheet, setSheet] = useState(false)
  const [position, setPosition] = useState(0)

  return (
    <YStack padding="6" gap="6" items="flex-start">
      <Text testID="part-result">{result}</Text>
      <YStack render="ul" padding={0} margin={0}>
        <YStack render="li" passThrough={!isWeb}>
          <ListItem
            render="div"
            {...compact}
            title="Itinerary"
            testID="trip-item"
            onPress={() => setResult('Selected')}
          />
        </YStack>
      </YStack>
      <Toast position="top-center">
        <Button onPress={() => toast('Trip saved', { duration: Infinity })}>
          Show notice
        </Button>
        <Toast.Viewport>
          <Toast.List
            renderItem={({ toast: item, index }) => (
              <Toast.Item toast={item} index={index}>
                <XStack padding="6" gap="6">
                  <Toast.Action
                    {...compact}
                    testID="notice-action"
                    onPress={() => setResult('Reverted')}
                  >
                    <Text>Undo</Text>
                  </Toast.Action>
                  <Toast.Close
                    {...compact}
                    testID="notice-close"
                    aria-label="Dismiss notice"
                  />
                </XStack>
              </Toast.Item>
            )}
          />
        </Toast.Viewport>
      </Toast>
      <Dialog>
        <Dialog.Trigger asChild>
          <Button>Show details</Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content padding="6" gap="6">
            <Dialog.Title>Trip details</Dialog.Title>
            <Dialog.Description>Review this trip.</Dialog.Description>
            <Dialog.Close {...compact} testID="details-close">
              <Text>Done</Text>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
      <Button onPress={() => setSheet(true)}>Show itinerary</Button>
      <Sheet
        modal
        open={sheet}
        onOpenChange={setSheet}
        snapPoints={[65, 40]}
        position={position}
        onPositionChange={setPosition}
      >
        <Sheet.Overlay />
        <Sheet.Handle testID="itinerary-handle" aria-label="Resize itinerary" />
        <Sheet.Container>
          <Text testID="sheet-position">{position}</Text>
        </Sheet.Container>
      </Sheet>
    </YStack>
  )
}
