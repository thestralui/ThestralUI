import { useRef, useState } from 'react'
import { hasNativeGestureHandler } from '../components/fixtureHosts'
import { Text, YStack } from 'thestralui'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'
import { SheetIntegrationStatus } from '../components/SheetIntegrationStatus'
import { sheetReadings } from '../components/sheetReadings'

const initialScroll = { offset: 0, min: 0, max: 0, events: 0 }
export function SheetScrollableDrag() {
  const [visible, setVisible] = useState(false)
  const [snap, setSnap] = useState({ current: 0, max: 0 })
  const [scroll, setScroll] = useState(initialScroll)
  const [items, setItems] = useState(20)
  const [ended, setEnded] = useState('(none)')
  const [closed, setClosed] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const sampled = useRef(0)
  const record = (label: string) => setHistory((events) => events.slice(-4).concat(label))
  function observe(offset: number) {
    setScroll((prior) => ({
      offset,
      min: Math.min(prior.min, offset),
      max: Math.max(prior.max, offset),
      events: prior.events + 1,
    }))
    if (Math.abs(offset - sampled.current) > 5) {
      sampled.current = offset
      record(`scroll:${Math.round(offset)}`)
    }
  }
  function reset() {
    sampled.current = 0
    setScroll((prior) => ({ ...initialScroll, offset: prior.offset }))
    setSnap((prior) => ({ ...prior, max: 0 }))
    setItems(10)
    setHistory([])
  }
  const status = sheetReadings(
    visible,
    <YStack gap="1">
      <Text testID="sheet-scrollable-drag-position">Sheet position: {snap.current}</Text>
      <Text testID="sheet-scrollable-drag-scroll-y">
        ScrollView Y: {scroll.offset.toFixed(0)}
      </Text>
      <Text testID="sheet-scrollable-drag-scroll-count">
        Scroll events: {scroll.events}
      </Text>
      <Text testID="sheet-scrollable-drag-min-scroll-y">
        Min scroll Y: {scroll.min.toFixed(0)}
      </Text>
      <Text testID="sheet-scrollable-drag-max-scroll-y">
        Max scroll Y: {scroll.max.toFixed(0)}
      </Text>
      <Text testID="sheet-scrollable-drag-max-position">Max position: {snap.max}</Text>
      <Text testID="sheet-scrollable-drag-unexpected-close">
        Unexpected close: {closed ? 'yes' : 'no'}
      </Text>
      <Text testID="sheet-scrollable-drag-transition-end">Transition end: {ended}</Text>
      <Text testID="sheet-scrollable-drag-events">
        Events: {history.join(', ') || '(none)'}
      </Text>
    </YStack>
  )
  return (
    <YStack testID="sheet-scrollable-drag-screen" padding="4" gap="3">
      <Text testID="sheet-scrollable-drag-title" fontSize="5">
        Sheet and list gesture handoff
      </Text>
      <SheetIntegrationStatus
        testID="sheet-scrollable-drag-rngh-status"
        name="RNGH"
        enabled={hasNativeGestureHandler()}
        showState
      />
      <Text testID="sheet-scrollable-drag-instructions">
        Reverse a drag at the top of the list and watch the scroll and snap positions.
      </Text>
      <YStack flexDirection="row" gap="2">
        <Button testID="sheet-scrollable-drag-trigger" onPress={() => setVisible(true)}>
          Open Sheet
        </Button>
        <Button testID="sheet-scrollable-drag-reset" onPress={reset}>
          Reset measurements
        </Button>
      </YStack>
      {status.screen}
      <Sheet
        modal
        open={visible}
        snapPoints={[85, 50]}
        snapPointsMode="percent"
        position={snap.current}
        transition="medium"
        dismissOnSnapToBottom
        zIndex={100000}
        onOpenChange={(next: boolean) => {
          if (!next && visible) setClosed(true)
          setVisible(next)
        }}
        onPositionChange={(current) => {
          setSnap((prior) => ({ current, max: Math.max(prior.max, current) }))
          record(`snap:${current}`)
        }}
        onTransition={({ phase, cause, finished }) => {
          if (phase === 'end')
            setEnded(`${cause} ${finished ? 'finished' : 'interrupted'}`)
        }}
      >
        <Sheet.Overlay
          testID="sheet-scrollable-drag-overlay"
          bg="color"
          transition="lazy"
          opacity="0.5 enter:0 exit:0"
        >
          {status.overlay}
        </Sheet.Overlay>
        <Sheet.Handle testID="sheet-scrollable-drag-handle" />
        <Sheet.Container testID="sheet-scrollable-drag-frame">
          <Sheet.Background />
          <Sheet.ScrollView
            testID="sheet-scrollable-drag-scrollview"
            scrollEventThrottle={16}
            onScroll={(event) => observe(event.nativeEvent.contentOffset.y)}
            onScrollBeginDrag={() => record('dragStart')}
            onScrollEndDrag={() => record('dragEnd')}
          >
            <YStack padding="4" gap="3">
              <Text testID="sheet-scrollable-drag-snap-label">
                Snap: {snap.current} | Scroll Y: {scroll.offset.toFixed(0)} | Items:{' '}
                {items}
              </Text>
              <Text testID="sheet-scrollable-drag-content-top" fontWeight="bold">
                Start of list
              </Text>
              <Button
                testID="sheet-scrollable-drag-add-items"
                onPress={() => setItems((count) => count + 5)}
              >
                Add five rows
              </Button>
              <Text testID="sheet-scrollable-drag-scroll-indicator" padding="2">
                Scroll Y: {scroll.offset.toFixed(0)}
              </Text>
              {Array.from({ length: items }, (_, index) => (
                <YStack
                  testID={`sheet-scrollable-drag-item-${index}`}
                  key={index}
                  minHeight={48}
                  justify="center"
                  px="3"
                  borderWidth={1}
                  borderColor="border-color"
                >
                  <Text>Item {index + 1}</Text>
                </YStack>
              ))}
              <Button
                testID="sheet-scrollable-drag-close"
                onPress={() => setVisible(false)}
              >
                Close Sheet
              </Button>
            </YStack>
          </Sheet.ScrollView>
        </Sheet.Container>
      </Sheet>
    </YStack>
  )
}
