import { useRef, useState, type ReactNode } from 'react'
import type { GestureResponderEvent } from 'react-native'
import { Paragraph, YStack } from 'thestralui'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'
import { sheetReadings } from '../components/sheetReadings'

type Content = 'no-scroll' | 'non-scrollable' | 'scrollable'

function ResistancePanel({ content }: { content: Content }) {
  const [visible, setVisible] = useState(false)
  const [snap, setSnap] = useState(0)
  const [scroll, setScroll] = useState({ offset: 0, events: 0 })
  const [changes, setChanges] = useState(0)
  const [transition, setTransition] = useState('')
  const start = useRef(0)
  const [touch, setTouch] = useState({ latest: 0, up: 0 })
  const id = (suffix: string) => `${content}-${suffix}`
  const long = content === 'scrollable'
  const plain = content === 'no-scroll'

  function recordTouch(event: GestureResponderEvent) {
    if (long && (scroll.offset > 0 || snap !== 0)) return
    const latest = event.nativeEvent.pageY
    setTouch((previous) => ({
      latest,
      up: Math.max(previous.up, start.current - latest),
    }))
  }

  const readings = (
    <YStack gap="2" padding="3">
      <Paragraph testID={id('snap-indicator')}>
        {long
          ? `Position: ${snap} | Scroll Y: ${scroll.offset.toFixed(0)}`
          : `Current snap point: ${snap}`}
      </Paragraph>
      <Paragraph testID={id(plain ? 'drag-indicator' : 'status')}>
        {plain
          ? `Max upward drag detected: ${touch.up.toFixed(0)}px`
          : long
            ? `Max upward drag (at top): ${touch.up.toFixed(0)}px`
            : `Scroll events: ${scroll.events} | Position changes: ${changes}`}
      </Paragraph>
      {content === 'non-scrollable' && (
        <Paragraph testID={id('transition')}>{transition}</Paragraph>
      )}
      <Button
        testID={id('reset')}
        onPress={() => {
          setTouch({ latest: 0, up: 0 })
          setScroll((current) => ({ ...current, events: 0 }))
          setChanges(0)
        }}
      >
        Reset measurements
      </Button>
      {long &&
        Array.from({ length: 20 }, (_, index) => (
          <Paragraph
            key={index}
            testID={`scrollable-item-${index}`}
            minHeight={58}
            padding="3"
          >
            Sample {index + 1}
          </Paragraph>
        ))}
      <Button testID={id('close')} onPress={() => setVisible(false)}>
        Close panel
      </Button>
    </YStack>
  )
  const measurements = sheetReadings(
    visible,
    <>
      <Paragraph testID={id('position')}>Position: {snap}</Paragraph>
      {plain ? (
        <>
          <Paragraph testID="no-scroll-max-drag">
            Max drag up: {touch.up.toFixed(0)}px
          </Paragraph>
          <Paragraph testID="no-scroll-last-drag">
            Last drag Y: {touch.latest.toFixed(0)}px
          </Paragraph>
        </>
      ) : (
        <>
          <Paragraph testID={id('scroll-y')}>
            Scroll Y: {scroll.offset.toFixed(0)}
          </Paragraph>
          {long ? (
            <>
              <Paragraph testID="scrollable-at-top">
                At scroll top: {scroll.offset <= 0 ? 'YES' : 'NO'}
              </Paragraph>
              <Paragraph testID="scrollable-max-drag">
                Max drag up (at top): {touch.up.toFixed(0)}px
              </Paragraph>
            </>
          ) : (
            <>
              <Paragraph testID="non-scrollable-scroll-count">
                Scroll events: {scroll.events}
              </Paragraph>
              <Paragraph testID="non-scrollable-drag-count">
                Drag events: {changes}
              </Paragraph>
            </>
          )}
        </>
      )}
    </>
  )
  return (
    <YStack gap="1">
      <Button testID={id('trigger')} onPress={() => setVisible(true)}>
        {plain ? 'Static frame' : long ? 'Overflowing scroll view' : 'Fitted scroll view'}
      </Button>
      {measurements.screen}
      <Sheet
        modal
        open={visible}
        onOpenChange={setVisible}
        snapPoints={long ? [80, 50] : [70, 40]}
        position={snap}
        onPositionChange={(next) => {
          setSnap(next)
          setChanges((count) => count + 1)
        }}
        onTransition={({ phase, cause, finished }) => {
          if (content === 'non-scrollable' && phase === 'end' && finished) {
            setTransition(`${cause} finished`)
          }
        }}
        snapPointsMode="percent"
        transition="medium"
        dismissOnSnapToBottom
        zIndex={100000}
      >
        <Sheet.Overlay
          testID={id('overlay')}
          transition="lazy"
          bg="color"
          opacity="0.5 enter:0 exit:0"
        >
          {measurements.overlay}
        </Sheet.Overlay>
        <Sheet.Handle testID={id('handle')} />
        <Sheet.Container
          testID={id('frame')}
          onTouchStart={(event) => {
            start.current = event.nativeEvent.pageY
          }}
          onTouchMove={recordTouch}
        >
          <Sheet.Background />
          {plain ? (
            readings
          ) : (
            <Sheet.ScrollView
              testID={id('scrollview')}
              scrollEventThrottle={16}
              onScroll={(event) => {
                const offset = event.nativeEvent.contentOffset.y
                setScroll((previous) => ({ offset, events: previous.events + 1 }))
              }}
            >
              {readings}
            </Sheet.ScrollView>
          )}
        </Sheet.Container>
      </Sheet>
    </YStack>
  )
}

export function SheetDragResistCase({ children }: { children?: ReactNode }) {
  return (
    <YStack testID="sheet-drag-resist-screen" padding="3" gap="2">
      <ResistancePanel content="no-scroll" />
      <ResistancePanel content="non-scrollable" />
      <ResistancePanel content="scrollable" />
      {children}
    </YStack>
  )
}
