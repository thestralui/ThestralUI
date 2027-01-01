import { useState } from 'react'
import { getGestureHandler } from 'thestralui/native'
import { getGestureHandlerConfig } from 'thestralui/gesture-handler'
import { Input, Sheet, Text, View, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'
import { sheetReadings } from '../components/sheetReadings'

const initialPresses = {
  post: 0,
  cancel: 0,
  scrollButton: 0,
  nestedView: 0,
  mediaCard: 0,
}

export function SheetPressRegressionCase() {
  const [visible, show] = useState(false)
  const [presses, setPresses] = useState(initialPresses)
  const count = (key: keyof typeof initialPresses) =>
    setPresses((previous) => ({ ...previous, [key]: previous[key] + 1 }))
  const status = sheetReadings(
    visible,
    <YStack padding="2">
      <Text testID="sheet-press-post-count">post: {presses.post}</Text>
      <Text testID="sheet-press-cancel-count">cancel: {presses.cancel}</Text>
      <Text testID="sheet-press-scroll-button-count">
        scrollButton: {presses.scrollButton}
      </Text>
      <Text testID="sheet-press-nested-view-count">nestedView: {presses.nestedView}</Text>
      <Text testID="sheet-press-media-card-count">mediaCard: {presses.mediaCard}</Text>
    </YStack>
  )
  return (
    <YStack testID="sheet-press-screen" padding="4" gap="3">
      <Text fontWeight="bold">Press targets in a moving sheet</Text>
      <XStack gap="2">
        <Text testID="sheet-press-press-rngh-status">
          pressRNGH: {getGestureHandler().isEnabled ? 'on' : 'off'}
        </Text>
        <Text testID="sheet-press-sheet-rngh-status">
          sheetRNGH: {getGestureHandlerConfig().sheet === false ? 'off' : 'on'}
        </Text>
      </XStack>
      <Button
        testID="sheet-press-trigger"
        onPress={() => {
          setPresses(initialPresses)
          show(true)
        }}
      >
        Open Sheet
      </Button>
      {status.screen}
      <Sheet
        modal
        open={visible}
        onOpenChange={show}
        snapPointsMode="fit"
        transition="medium"
        moveOnKeyboardChange
        dismissOnSnapToBottom
        zIndex={100000}
      >
        <Sheet.Overlay
          testID="sheet-press-overlay"
          transition="lazy"
          bg="color"
          opacity="0.5 enter:0 exit:0"
        >
          {status.overlay}
        </Sheet.Overlay>
        <Sheet.Container testID="sheet-press-frame">
          <Sheet.Background bg="background" />
          <Sheet.ScrollView
            testID="sheet-press-scrollview"
            keyboardShouldPersistTaps="handled"
            maxHeight={520}
          >
            <YStack padding="4" gap="3">
              <Text fontSize="5">Edit attachment</Text>
              <Input testID="sheet-press-input" aria-label="Attachment title" />
              <Button
                testID="sheet-press-scroll-button"
                onPress={() => count('scrollButton')}
              >
                Choose file
              </Button>
              <View
                testID="sheet-press-nested-view"
                self="flex-start"
                px="3"
                py="2"
                rounded="3"
                hitSlop={10}
                opacity="press:0.6"
                bg="press:color-5"
                onPress={() => count('nestedView')}
              >
                <Text>Add a label ({presses.nestedView})</Text>
              </View>
              <View
                testID="sheet-press-media-card"
                p="4"
                borderWidth={2}
                borderStyle="dashed"
                borderColor="border-color"
                rounded="4"
                bg="press:color-5"
                onPress={() => count('mediaCard')}
              >
                <Text>Select attachment ({presses.mediaCard})</Text>
              </View>
              <Button testID="sheet-press-close" onPress={() => show(false)}>
                Close
              </Button>
            </YStack>
          </Sheet.ScrollView>
          <YStack px="3" pt="3" pb="8" borderTopWidth={1} borderColor="border-color">
            <XStack gap="3" justify="flex-end">
              <Button
                testID="sheet-press-footer-cancel"
                variant="outlined"
                onPress={() => count('cancel')}
              >
                Cancel
              </Button>
              <Button testID="sheet-press-footer-post" onPress={() => count('post')}>
                Post
              </Button>
            </XStack>
          </YStack>
        </Sheet.Container>
      </Sheet>
    </YStack>
  )
}
