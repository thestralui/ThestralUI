import { getConfig } from 'thestralui/styling'
import { useEffect, useRef, useState } from 'react'
import { Keyboard } from 'react-native'
import ActionSheet, {
  type ActionSheetRef,
  ScrollView as ReferenceScroll,
} from 'react-native-actions-sheet'
import { getGestureHandler } from 'thestralui/native'
import { Button, Input, Sheet, Text, XStack, YStack } from 'thestralui'
import { SheetIntegrationStatus } from '../components/SheetIntegrationStatus'

export function SheetKeyboardDragCase() {
  const reference = useRef<ActionSheetRef>(null)
  const [visible, show] = useState(false)
  const [snap, setSnap] = useState(0)
  const [settledY, setSettledY] = useState<number>()
  const [height, setHeight] = useState(0)
  const [events, setEvents] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  function record(value: string) {
    setEvents((prior) => prior.slice(-6).concat(value))
  }

  useEffect(() => {
    const opened = Keyboard.addListener('keyboardDidShow', ({ endCoordinates }) => {
      setHeight(endCoordinates.height)
      record(`kb-show:${Math.round(endCoordinates.height)}`)
    })
    const closed = Keyboard.addListener('keyboardDidHide', () => {
      setHeight(0)
      record('kb-hide')
    })
    return () => {
      opened.remove()
      closed.remove()
    }
  }, [])
  function dismiss() {
    Keyboard.dismiss()
    record('manual-kb-dismiss')
  }

  const status = (
    <XStack gap="2" flexWrap="wrap">
      <Text testID="sheet-keyboard-drag-position">Sheet position: {snap}</Text>
      <Text testID="sheet-keyboard-drag-kb-height">Keyboard height: {height}</Text>
      <Text testID="sheet-keyboard-drag-kb-visible">
        Keyboard: {height > 0 ? 'visible' : 'hidden'}
      </Text>
    </XStack>
  )

  return (
    <YStack testID="sheet-keyboard-drag-screen" padding="4" gap="3">
      <Text testID="sheet-keyboard-drag-title" fontSize="5">
        Keyboard handoff during a drag
      </Text>
      <XStack gap="3">
        <SheetIntegrationStatus
          testID="sheet-keyboard-drag-rngh-status"
          name="RNGH"
          enabled={getGestureHandler().isEnabled}
        />
        <SheetIntegrationStatus
          testID="sheet-keyboard-drag-kbc-status"
          name="KBC"
          enabled={!!getConfig().afterKeyboardDismiss}
        />
      </XStack>
      <Text testID="sheet-keyboard-drag-instructions">
        Focus either field, then pull the handle down.
      </Text>
      <XStack gap="2">
        <Button testID="sheet-keyboard-drag-trigger" onPress={() => show(true)}>
          Open Sheet
        </Button>
        <Button
          testID="sheet-keyboard-drag-action-trigger"
          onPress={() => reference.current?.show()}
        >
          Open reference
        </Button>
      </XStack>
      <Button
        testID="sheet-keyboard-drag-reset"
        onPress={() => {
          setDraft('')
          setEvents([])
        }}
      >
        Reset observations
      </Button>
      <YStack gap="1">
        {!visible && status}
        <Text testID="sheet-keyboard-drag-events">
          Events: {events.join(', ') || '(none)'}
        </Text>
      </YStack>
      <Sheet
        modal
        open={visible}
        onOpenChange={show}
        snapPointsMode="percent"
        snapPoints={[80, 50]}
        position={snap}
        onPositionChange={(index) => {
          setSnap(index)
          record(`snap:${index}`)
        }}
        onTransition={({ phase, cause, finished, position }) => {
          if (phase === 'end' && finished && cause !== 'close') {
            setSettledY(position)
          }
        }}
        moveOnKeyboardChange
        dismissOnSnapToBottom
        transition="medium"
        zIndex={100000}
      >
        <Sheet.Overlay
          testID="sheet-keyboard-drag-overlay"
          transition="lazy"
          bg="color"
          opacity="0.5 enter:0 exit:0"
        />
        <Sheet.Handle testID="sheet-keyboard-drag-handle" />
        <Sheet.Container testID="sheet-keyboard-drag-frame">
          <Sheet.Background />
          <Sheet.ScrollView
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
          >
            <YStack gap="4" padding="4">
              <XStack justify="space-between">
                <Text testID="sheet-keyboard-drag-sheet-title" fontSize="5">
                  Edit details
                </Text>
                {settledY !== undefined && (
                  <Text testID="sheet-keyboard-drag-settled-y">{settledY}</Text>
                )}
              </XStack>
              <Input
                testID="sheet-keyboard-drag-input"
                aria-label="Name"
                value={draft}
                onChangeText={setDraft}
                onFocus={() => record('input-focus')}
                onBlur={() => record('input-blur')}
              />
              <Input
                testID="sheet-keyboard-drag-input-2"
                aria-label="Description"
                onFocus={() => record('input2-focus')}
                onBlur={() => record('input2-blur')}
              />
              <Button testID="sheet-keyboard-drag-dismiss-kb" onPress={dismiss}>
                Dismiss Keyboard
              </Button>
              <Button testID="sheet-keyboard-drag-close" onPress={() => show(false)}>
                Close Sheet
              </Button>
              {/* The live height can wrap as the keyboard opens. Keep the tap targets still. */}
              {visible && status}
              <YStack height={300} justify="center">
                <Text>Drag surface</Text>
              </YStack>
            </YStack>
          </Sheet.ScrollView>
        </Sheet.Container>
      </Sheet>
      <ActionSheet
        ref={reference}
        initialSnapIndex={0}
        snapPoints={[80, 50]}
        gestureEnabled
        keyboardHandlerEnabled
        containerStyle={{ height: '100%', maxHeight: '100%' }}
      >
        <ReferenceScroll
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          style={{ flexShrink: 1 }}
        >
          <YStack gap="4" padding="4">
            <Text fontSize="5">Reference keyboard behavior</Text>
            <Input
              aria-label="Reference name"
              onFocus={() => record('as-input-focus')}
              onBlur={() => record('as-input-blur')}
            />
            <Input
              aria-label="Reference description"
              onFocus={() => record('as-input2-focus')}
              onBlur={() => record('as-input2-blur')}
            />
            <Button
              onPress={() => {
                Keyboard.dismiss()
                record('as-manual-kb-dismiss')
              }}
            >
              Dismiss Keyboard
            </Button>
            <Button onPress={() => reference.current?.hide()}>Close Sheet</Button>
            <YStack height={300} justify="center">
              <Text>Drag surface</Text>
            </YStack>
          </YStack>
        </ReferenceScroll>
      </ActionSheet>
    </YStack>
  )
}
