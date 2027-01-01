import { useState, useSyncExternalStore } from 'react'
import { Keyboard } from 'react-native'
import { Image, Input, Sheet, Text, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'
import { TEST_IMAGE_WIDE } from './testImage'
import { sheetReadings } from '../components/sheetReadings'

function createProbe() {
  const initial = { offset: 0, peak: 0, events: [] as string[] }
  let reading = initial
  const listeners = new Set<() => void>()
  function publish(next: typeof initial) {
    reading = next
    listeners.forEach((notify) => notify())
  }
  return {
    subscribe(notify: () => void) {
      listeners.add(notify)
      return () => {
        listeners.delete(notify)
      }
    },
    read: () => reading,
    clear: () => publish(initial),
    event(name: string) {
      publish({ ...reading, events: [...reading.events.slice(-6), name] })
    },
    scroll(y: number) {
      const offset = Math.max(0, Math.round(y))
      if (reading.offset !== offset)
        publish({ ...reading, offset, peak: Math.max(offset, reading.peak) })
    },
  }
}

function ScrollProbe({ probe }: { probe: ReturnType<typeof createProbe> }) {
  const { offset, peak, events } = useSyncExternalStore(
    probe.subscribe,
    probe.read,
    probe.read
  )
  return (
    <YStack gap="2">
      <Text testID="sheet-kb-fit-scroll-y">Scroll Y: {offset}</Text>
      <Text testID="sheet-kb-fit-max-scroll-y">Max scroll Y: {peak}</Text>
      <Text testID="sheet-kb-fit-events">Events: {events.join(', ') || '(none)'}</Text>
    </YStack>
  )
}

export function SheetKeyboardFitContentCase() {
  const [probe] = useState(createProbe)
  const [visible, setVisible] = useState(false)
  const [size, setSize] = useState<'tall' | 'short' | null>(null)
  function choose(next: typeof size) {
    setSize(next)
    probe.event(next ? `load-${next}` : 'reset')
  }
  const status = sheetReadings(visible, <ScrollProbe probe={probe} />)
  return (
    <YStack testID="sheet-kb-fit-screen" padding="4" gap="4">
      <Text fontSize="5">Fit height while editing an image caption</Text>
      <Text>Measure scroll position before and after the image changes size.</Text>
      <Button
        testID="sheet-kb-fit-trigger"
        onPress={() => {
          probe.clear()
          setVisible(true)
        }}
      >
        Open Sheet
      </Button>
      {status.screen}
      <Sheet
        modal
        open={visible}
        onOpenChange={setVisible}
        snapPointsMode="fit"
        moveOnKeyboardChange
        dismissOnSnapToBottom
        zIndex={100000}
        transition="medium"
      >
        <Sheet.Overlay bg="color" transition="lazy" opacity="0.5 enter:0 exit:0">
          {status.overlay}
        </Sheet.Overlay>
        <Sheet.Container testID="sheet-kb-fit-frame">
          <Sheet.Background />
          <Sheet.ScrollView
            testID="sheet-kb-fit-scrollview"
            scrollEventThrottle={16}
            onScroll={(event) => probe.scroll(event.nativeEvent.contentOffset.y)}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
          >
            <YStack gap="4" padding="4">
              <Text fontWeight="bold" fontSize="5">
                Image caption
              </Text>
              <Input
                testID="sheet-kb-fit-input"
                aria-label="Caption"
                onFocus={() => probe.event('focus')}
                onBlur={() => probe.event('blur')}
              />
              {size === null ? (
                <YStack
                  testID="sheet-kb-fit-placeholder"
                  height={150}
                  justify="center"
                  items="center"
                  bg="background-hover"
                >
                  <Text>Select an image size</Text>
                </YStack>
              ) : (
                <Image
                  alt="Size preview"
                  testID="sheet-kb-fit-image"
                  source={{ uri: TEST_IMAGE_WIDE }}
                  width="100%"
                  height={size === 'tall' ? 300 : 100}
                />
              )}
              <XStack gap="2">
                <Button
                  flex={1}
                  testID="sheet-kb-fit-load-tall"
                  onPress={() => choose('tall')}
                >
                  Tall
                </Button>
                <Button
                  flex={1}
                  testID="sheet-kb-fit-load-short"
                  onPress={() => choose('short')}
                >
                  Short
                </Button>
                <Button flex={1} testID="sheet-kb-fit-reset" onPress={() => choose(null)}>
                  Clear
                </Button>
              </XStack>
              <Button
                testID="sheet-kb-fit-dismiss-kb"
                onPress={() => {
                  Keyboard.dismiss()
                  probe.event('dismiss-kb')
                }}
              >
                Dismiss keyboard
              </Button>
              <Button testID="sheet-kb-fit-post" onPress={() => probe.event('post')}>
                Post
              </Button>
              <Button testID="sheet-kb-fit-close" onPress={() => setVisible(false)}>
                Close
              </Button>
            </YStack>
          </Sheet.ScrollView>
        </Sheet.Container>
      </Sheet>
    </YStack>
  )
}
