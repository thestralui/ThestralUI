import { useState, type ReactNode } from 'react'
import { Button, Paragraph, Sheet, YStack } from 'thestralui'

function useDragState() {
  const [open, onOpenChange] = useState(false)
  const [position, onPositionChange] = useState(0)
  return { open, onOpenChange, position, onPositionChange }
}

type PanelProps = {
  prefix: string
  mode: 'percent' | 'constant'
  snapPoints: number[]
  open: boolean
  onOpenChange: (open: boolean) => void
  position?: number
  onPositionChange?: (position: number) => void
  children: ReactNode
}
function DragPanel({ prefix, mode, children, ...control }: PanelProps) {
  return (
    <Sheet
      {...control}
      modal
      snapPointsMode={mode}
      dismissOnSnapToBottom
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
      <Sheet.Container testID={`${prefix}-frame`} padding="4" gap="3">
        <Sheet.Background />
        {children}
      </Sheet.Container>
    </Sheet>
  )
}

function PercentageStops() {
  const state = useDragState()
  return (
    <>
      <Button testID="drag-percent-trigger" onPress={() => state.onOpenChange(true)}>
        Open percentage stops
      </Button>
      <Paragraph testID="drag-percent-position">Position: {state.position}</Paragraph>
      <DragPanel prefix="drag-percent" mode="percent" snapPoints={[80, 40]} {...state}>
        <YStack flex={1} gap="3">
          <Paragraph testID="drag-percent-snap-indicator">
            Current snap point index: {state.position}
          </Paragraph>
          <Paragraph>Upper stop: 80%</Paragraph>
          <Paragraph>Lower stop: 40%</Paragraph>
          <Paragraph>Release beyond the lower stop to dismiss.</Paragraph>
        </YStack>
        <Button testID="drag-percent-close" onPress={() => state.onOpenChange(false)}>
          Dismiss percentage panel
        </Button>
      </DragPanel>
    </>
  )
}

function PixelStops() {
  const state = useDragState()
  return (
    <>
      <Button testID="drag-constant-trigger" onPress={() => state.onOpenChange(true)}>
        Open fixed stops
      </Button>
      <Paragraph testID="drag-constant-position">Position: {state.position}</Paragraph>
      <DragPanel
        prefix="drag-constant"
        mode="constant"
        snapPoints={[500, 250]}
        {...state}
      >
        <YStack flex={1} gap="3">
          <Paragraph testID="drag-constant-snap-indicator">
            Current snap point index: {state.position}
          </Paragraph>
          <Paragraph>Upper stop: 500px</Paragraph>
          <Paragraph>Lower stop: 250px</Paragraph>
        </YStack>
        <Button testID="drag-constant-close" onPress={() => state.onOpenChange(false)}>
          Dismiss fixed panel
        </Button>
      </DragPanel>
    </>
  )
}

function DismissCount() {
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(0)
  function changeVisibility(visible: boolean) {
    setOpen(visible)
    if (!visible) setCount((previous) => previous + 1)
  }
  return (
    <>
      <Button testID="dismiss-drag-trigger" onPress={() => setOpen(true)}>
        Open one-stop panel
      </Button>
      <Paragraph testID="dismiss-drag-count">Dismissals: {count}</Paragraph>
      <DragPanel
        prefix="dismiss-drag"
        mode="percent"
        snapPoints={[50]}
        open={open}
        onOpenChange={changeVisibility}
      >
        <Paragraph>Single stop: 50%</Paragraph>
        <Paragraph>Drag the handle below the stop.</Paragraph>
        <Button testID="dismiss-drag-close" onPress={() => setOpen(false)}>
          Dismiss one-stop panel
        </Button>
      </DragPanel>
    </>
  )
}

export function SheetDragCase() {
  return (
    <YStack padding="3" gap="2">
      <PercentageStops />
      <PixelStops />
      <DismissCount />
    </YStack>
  )
}
