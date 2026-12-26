import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { useWindowDimensions } from '../components/fixtureHosts'
import { Button, Input, Sheet, Text, TextArea, XStack, YStack } from 'thestralui'
import { reportSheetLayout, startSheetTracker } from './sheetFrameTracker'

function PositionReadout() {
  const position = Sheet.useAnimatedPosition()
  const evidence = {
    screenSize: position.screenSize,
    minY: position.minY,
    snapOffset: position.snapOffsets[0],
  }
  return (
    <Text testID="sheet-web-kb-af-public-geometry" display="none">
      {JSON.stringify(evidence)}
    </Text>
  )
}

export function SheetWebKeyboardAutoFocusCase() {
  const params = new URLSearchParams(
    typeof window === 'undefined' ? '' : window.location.search
  )
  const [visible, setVisible] = useState(params.get('open') === '1')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const titleInput = useRef<ComponentRef<typeof Input>>(null)
  const bodyInput = useRef<ComponentRef<typeof TextArea>>(null)
  const focusBody = params.get('focus') === 'body'
  const tracking = params.get('track') === '1'
  const viewport = useWindowDimensions()
  useEffect(() => {
    if (tracking) return startSheetTracker()
  }, [tracking])
  useEffect(() => {
    if (visible) (focusBody ? bodyInput.current : titleInput.current)?.focus()
  }, [focusBody, visible])
  return (
    <YStack testID="sheet-web-kb-af-screen" padding="4" gap="4">
      <Text fontSize="5" fontWeight="bold">
        Focus during panel opening
      </Text>
      {params.get('bait') === '1' && (
        <Input testID="sheet-web-kb-af-bait" aria-label="Focus before opening" />
      )}
      <Button testID="sheet-web-kb-af-open" onPress={() => setVisible(true)}>
        Open Sheet
      </Button>
      <Sheet
        modal
        open={visible}
        onOpenChange={setVisible}
        snapPointsMode="fit"
        moveOnKeyboardChange
        transition="medium"
        dismissOnSnapToBottom
        zIndex={100000}
      >
        <Sheet.Overlay transition="lazy" bg="color" opacity="0.5 enter:0 exit:0" />
        <Sheet.Container
          testID="sheet-web-kb-af-frame"
          rounded="6"
          onLayout={tracking ? (event) => reportSheetLayout('frame', event) : undefined}
        >
          <Sheet.Background />
          <PositionReadout />
          <Sheet.ScrollView
            testID="sheet-web-kb-af-scrollview"
            keyboardShouldPersistTaps="handled"
            maxHeight={Math.round(viewport.height * 0.7)}
            onLayout={
              tracking ? (event) => reportSheetLayout('scroll', event) : undefined
            }
          >
            <YStack padding="4" gap="4">
              <Text fontSize="6" fontWeight="bold">
                Edit record
              </Text>
              <Input
                ref={titleInput}
                testID="sheet-web-kb-af-title"
                aria-label="Record title"
                value={title}
                onChangeText={setTitle}
              />
              <TextArea
                ref={bodyInput}
                testID="sheet-web-kb-af-body"
                aria-label="Record notes"
                minHeight={120}
                value={body}
                onChangeText={setBody}
              />
              <YStack height={220} bg="background-hover" items="center" justify="center">
                <Text>Scroll to the action row</Text>
              </YStack>
              <XStack gap="3" justify="flex-end">
                <Button testID="sheet-web-kb-af-cancel" onPress={() => setVisible(false)}>
                  Cancel
                </Button>
                <Button testID="sheet-web-kb-af-post" theme="green">
                  Post Thread
                </Button>
              </XStack>
            </YStack>
          </Sheet.ScrollView>
        </Sheet.Container>
      </Sheet>
    </YStack>
  )
}
