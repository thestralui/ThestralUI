import { useState } from 'react'
import { Button, Paragraph, Sheet, YStack } from 'thestralui'

export function SheetOnAnimationCompleteCase() {
  const [shown, setShown] = useState(false)
  const [completed, report] = useState({ count: 0, state: '' })
  return (
    <YStack gap="2" padding="3">
      <Paragraph testID="event-count">{completed.count}</Paragraph>
      <Paragraph testID="last-event">{completed.state}</Paragraph>
      <Button testID="sheet-open-trigger" onPress={() => setShown(true)}>
        Show panel
      </Button>
      <Sheet
        modal
        open={shown}
        onOpenChange={setShown}
        snapPoints={[40]}
        transition="quick"
        dismissOnSnapToBottom
        unmountChildrenWhenHidden
        onTransition={({ phase, finished, cause }) => {
          if (phase === 'end' && finished !== false)
            report((previous) => ({
              count: previous.count + 1,
              state: cause === 'close' ? 'closed' : 'opened',
            }))
        }}
      >
        <Sheet.Overlay opacity="0.5 enter:0 exit:0" />
        <Sheet.Handle testID="sheet-handle" height={24} />
        <Sheet.Container testID="sheet-frame" padding="3">
          <Sheet.Background />
          <Paragraph>Transition target</Paragraph>
          <Button testID="sheet-close" onPress={() => setShown(false)}>
            Dismiss panel
          </Button>
        </Sheet.Container>
      </Sheet>
    </YStack>
  )
}
