import { useState, type ReactNode } from 'react'
import { Button, H2, Paragraph, Sheet, YStack } from 'thestralui'

function usePanelState() {
  const [open, onOpenChange] = useState(false)
  const [position, onPositionChange] = useState(0)
  return { open, onOpenChange, position, onPositionChange }
}

type PanelProps = ReturnType<typeof usePanelState> & {
  prefix: string
  snapPoints: number[]
  children: ReactNode
}
function ScrollLockedPanel({ prefix, snapPoints, children, ...state }: PanelProps) {
  return (
    <Sheet
      {...state}
      modal
      dismissOnSnapToBottom
      snapPoints={snapPoints}
      snapPointsMode="percent"
      zIndex={100000}
      transition="medium"
    >
      <Sheet.Overlay
        testID={`${prefix}-overlay`}
        transition="lazy"
        bg="color"
        opacity="0.5 enter:0 exit:0"
      />
      <Sheet.Handle testID={`${prefix}-handle`} />
      <Sheet.Container testID={`${prefix}-frame`} padding="4">
        <Sheet.Background />
        {children}
      </Sheet.Container>
    </Sheet>
  )
}

function PlainPanel() {
  const state = usePanelState()
  return (
    <>
      <Button testID="basic-scroll-lock-trigger" onPress={() => state.onOpenChange(true)}>
        Show stationary panel
      </Button>
      <ScrollLockedPanel {...state} prefix="basic-scroll-lock" snapPoints={[70, 40]}>
        <Paragraph testID="basic-scroll-lock-snap-indicator">
          Current snap point: {state.position}
        </Paragraph>
        <Paragraph>Document scroll position is held while this panel is open.</Paragraph>
        <YStack flex={1} justify="center">
          <Paragraph>Handle movement changes the snap point.</Paragraph>
        </YStack>
        <Button
          testID="basic-scroll-lock-close"
          onPress={() => state.onOpenChange(false)}
        >
          Return to document
        </Button>
      </ScrollLockedPanel>
    </>
  )
}

function ScrollingPanel() {
  const state = usePanelState()
  return (
    <>
      <Button testID="scrollview-sheet-trigger" onPress={() => state.onOpenChange(true)}>
        Show scrollable panel
      </Button>
      <ScrollLockedPanel {...state} prefix="scrollview-sheet" snapPoints={[85, 50]}>
        <Paragraph testID="scrollview-sheet-snap-indicator">
          Current snap point: {state.position}
        </Paragraph>
        <Sheet.ScrollView testID="scrollview-sheet-scrollview">
          <YStack gap="2" padding="2">
            <Paragraph>Panel rows</Paragraph>
            <Paragraph>Scroll within the panel to move the rows.</Paragraph>
            {Array.from({ length: 20 }, (_, index) => (
              <Paragraph
                minHeight={64}
                key={index}
                testID={`scrollview-content-${index}`}
              >
                Panel row {index + 1}
              </Paragraph>
            ))}
            <Button
              testID="scrollview-sheet-close"
              onPress={() => state.onOpenChange(false)}
            >
              Return to document
            </Button>
          </YStack>
        </Sheet.ScrollView>
      </ScrollLockedPanel>
    </>
  )
}

export function SheetScrollLockCase() {
  return (
    <YStack minHeight="web:200vh" padding="3" gap="2">
      <H2>Document and panel scrolling</H2>
      <Paragraph testID="scroll-indicator">
        The sheet triggers follow the document rows.
      </Paragraph>
      {Array.from({ length: 8 }, (_, index) => (
        <Paragraph minHeight={64} key={index}>
          Before panel {index + 1}
        </Paragraph>
      ))}
      <PlainPanel />
      <ScrollingPanel />
      {Array.from({ length: 30 }, (_, index) => (
        <Paragraph minHeight={64} key={index} testID={`body-content-${index}`}>
          Document row {index + 1}
        </Paragraph>
      ))}
    </YStack>
  )
}
