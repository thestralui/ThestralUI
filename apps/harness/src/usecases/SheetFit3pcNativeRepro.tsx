import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  Button,
  Input,
  Paragraph,
  Portal,
  Sheet,
  useWindowDimensions,
  View,
  YStack,
} from 'thestralui'
import { isAndroid } from 'thestralui/styling'

export function SheetFit3pcNativeRepro() {
  const { top } = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const [visible, setVisible] = useState(false)
  const input = useRef<ComponentRef<typeof Input>>(null)
  const focusTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => {
    const openTimer = setTimeout(() => setVisible(true), 400)
    return () => {
      clearTimeout(openTimer)
      clearTimeout(focusTimer.current)
    }
  }, [])

  const marker = (
    <View
      testID="repro-3pc-native-safearea-marker"
      pointerEvents="none"
      position="absolute"
      top={top}
      left={0}
      right={0}
      height={2}
      bg="red"
    />
  )
  return (
    <YStack flex={1} justify="center" padding="4">
      {/* Measure the OS inset from the same screen origin as the modal sheet. */}
      {!isAndroid && <Portal zIndex={1000000}>{marker}</Portal>}
      <Paragraph>Top safe area: {top}</Paragraph>
      <Button testID="repro-3pc-native-trigger" onPress={() => setVisible(true)}>
        Open searchable list
      </Button>
      <Sheet
        modal
        open={visible}
        onOpenChange={setVisible}
        snapPointsMode="fit"
        transition="medium"
        dismissOnSnapToBottom
        moveOnKeyboardChange
        zIndex={250000}
        onTransition={(event) => {
          if (event.phase !== 'end') return
          clearTimeout(focusTimer.current)
          if (event.cause === 'open')
            focusTimer.current = setTimeout(() => input.current?.focus(), 150)
        }}
      >
        <Sheet.Overlay
          testID="repro-3pc-native-overlay"
          bg="color-5"
          opacity="0.5 enter:0 exit:0"
        >
          {isAndroid && marker}
        </Sheet.Overlay>
        <Sheet.Container testID="repro-3pc-native-frame" overflow="hidden">
          <Sheet.Background />
          <Sheet.ScrollView
            testID="repro-3pc-native-scrollview"
            maxHeight={Math.round(height * 0.7)}
            keyboardShouldPersistTaps="handled"
          >
            <YStack padding="4" gap="3">
              <Paragraph>Search records</Paragraph>
              <Input ref={input} testID="repro-3pc-native-input" aria-label="Query" />
              {Array.from({ length: 30 }, (_, index) => (
                <YStack
                  testID={`repro-3pc-native-item-${index}`}
                  key={index}
                  minHeight={56}
                  justify="center"
                >
                  <Paragraph>Record {index + 1}</Paragraph>
                </YStack>
              ))}
              <Button testID="repro-3pc-native-close" onPress={() => setVisible(false)}>
                Close list
              </Button>
            </YStack>
          </Sheet.ScrollView>
        </Sheet.Container>
      </Sheet>
    </YStack>
  )
}
