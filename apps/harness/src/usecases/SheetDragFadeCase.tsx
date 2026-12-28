import { useState, type ComponentType } from 'react'
import {
  Button,
  Paragraph,
  Sheet,
  View,
  YStack,
  useAnimatedNumberStyle,
  useAnimationDriver,
} from 'thestralui'

type BackdropProps = {
  style: unknown
  transition: 'quick'
  disableClassName: boolean
  testID: string
  'data-testid': string
}

function Backdrop() {
  const { value, screenSize } = Sheet.useAnimatedPosition()
  const driver = useAnimationDriver()
  const numberView = 'NumberView' in driver ? driver.NumberView : undefined
  const Surface = (numberView ?? driver.View ?? View) as ComponentType<BackdropProps>
  const opacity = useAnimatedNumberStyle(value, (offset: number) => {
    'worklet'
    const visibleHeight = Math.max(0, screenSize - offset)
    return { opacity: screenSize ? (0.6 * visibleHeight) / screenSize : 0 }
  })
  return (
    <Surface
      testID="drag-fade-backdrop"
      data-testid="drag-fade-backdrop"
      transition="quick"
      disableClassName
      style={[
        {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'black',
        },
        opacity,
      ]}
    />
  )
}

export function SheetDragFadeCase() {
  const [visible, changeVisibility] = useState(false)
  return (
    <YStack gap="2" padding="3">
      <Button testID="drag-fade-open" onPress={() => changeVisibility(true)}>
        Show position sample
      </Button>
      <Sheet
        snapPoints={[80, 40]}
        open={visible}
        onOpenChange={changeVisibility}
        transition="quick"
        dismissOnSnapToBottom
        modal
      >
        <Sheet.Overlay backgroundColor="transparent" testID="drag-fade-overlay">
          <Backdrop />
        </Sheet.Overlay>
        <Sheet.Handle height={16} testID="drag-fade-handle" bg="color-8" />
        <Sheet.Container padding="3" testID="drag-fade-frame">
          <Sheet.Background />
          <Paragraph>Backdrop opacity follows the handle.</Paragraph>
          <Button testID="drag-fade-close" onPress={() => changeVisibility(false)}>
            Dismiss
          </Button>
        </Sheet.Container>
      </Sheet>
    </YStack>
  )
}
