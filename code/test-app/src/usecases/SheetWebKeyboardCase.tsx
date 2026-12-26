import { useEffect, useState, useSyncExternalStore } from 'react'
import { useWindowDimensions } from '../components/fixtureHosts'
import { Button, Input, Sheet, Text, TextArea, XStack, YStack } from 'thestralui'
import { reportSheetLayout, startSheetTracker } from './sheetFrameTracker'

function subscribeViewport(listener: () => void) {
  const viewport = window.visualViewport
  window.addEventListener('resize', listener)
  viewport?.addEventListener('resize', listener)
  return () => {
    window.removeEventListener('resize', listener)
    viewport?.removeEventListener('resize', listener)
  }
}
function viewportSummary() {
  const inner = window.innerHeight
  const visible = Math.round(window.visualViewport?.height ?? inner)
  return `inner=${inner} vv=${visible} kb=${Math.max(0, inner - visible)}`
}
function ViewportReadout() {
  const dimensions = useSyncExternalStore(subscribeViewport, viewportSummary, () => '')
  return (
    <YStack
      position="web:fixed"
      top={0}
      right={0}
      left={0}
      zIndex={9999999}
      pointerEvents="none"
      bg="red-600"
      px="3"
      py="2"
    >
      <Text testID="hud" color="white" fontSize={14} fontWeight="bold">
        {dimensions}
      </Text>
    </YStack>
  )
}

export function SheetWebKeyboardCase() {
  const params = new URLSearchParams(
    typeof window === 'undefined' ? '' : window.location.search
  )
  const [visible, setVisible] = useState(params.get('open') === '1')
  const [avoidKeyboard, setAvoidKeyboard] = useState(params.get('kb') !== '0')
  const [entry, setEntry] = useState({ title: '', body: '' })
  const { height } = useWindowDimensions()
  const tracking = params.get('track') === '1'
  useEffect(() => {
    if (tracking) return startSheetTracker()
  }, [tracking])
  const updateBody = (body: string) => setEntry((previous) => ({ ...previous, body }))
  return (
    <YStack testID="sheet-web-kb-screen" padding="4" gap="4">
      <ViewportReadout />
      <Text fontSize="5" fontWeight="bold">
        Keyboard and panel viewport
      </Text>
      <Button
        testID="sheet-web-kb-toggle"
        theme={avoidKeyboard ? 'green' : 'red'}
        onPress={() => setAvoidKeyboard((previous) => !previous)}
      >
        Keyboard adjustment {avoidKeyboard ? 'enabled' : 'disabled'}
      </Button>
      <Button testID="sheet-web-kb-open" onPress={() => setVisible(true)}>
        Open Sheet
      </Button>
      <Sheet
        modal
        dismissOnSnapToBottom
        open={visible}
        onOpenChange={setVisible}
        snapPointsMode="fit"
        transition="bouncy"
        moveOnKeyboardChange={avoidKeyboard}
        zIndex={100000}
      >
        <Sheet.Overlay
          testID="sheet-web-kb-overlay"
          transition="lazy"
          bg="color"
          opacity="0.5 enter:0 exit:0"
        />
        <Sheet.Container
          testID="sheet-web-kb-frame"
          rounded="6"
          onLayout={tracking ? (event) => reportSheetLayout('frame', event) : undefined}
        >
          <Sheet.Background />
          <Sheet.ScrollView
            testID="sheet-web-kb-scrollview"
            maxHeight={Math.round(height * 0.7)}
            keyboardShouldPersistTaps="handled"
            onLayout={
              tracking ? (event) => reportSheetLayout('scroll', event) : undefined
            }
          >
            <YStack padding="4" gap="4">
              <Text fontSize="6" fontWeight="bold">
                Edit record
              </Text>
              <Input
                testID="sheet-web-kb-title"
                aria-label="Record title"
                value={entry.title}
                onChangeText={(title) => setEntry((previous) => ({ ...previous, title }))}
              />
              <TextArea
                testID="sheet-web-kb-body"
                aria-label="Record notes"
                minHeight={120}
                value={entry.body}
                onChangeText={updateBody}
              />
              <YStack height={360} bg="background-hover" items="center" justify="center">
                <Text>Scroll to the footer field</Text>
              </YStack>
              <Input
                testID="sheet-web-kb-bottom"
                aria-label="Footer notes"
                value={entry.body}
                onChangeText={updateBody}
              />
              <XStack gap="3" justify="flex-end">
                <Button testID="sheet-web-kb-cancel" onPress={() => setVisible(false)}>
                  Cancel
                </Button>
                <Button testID="sheet-web-kb-post" theme="green">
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
