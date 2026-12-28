import { useState, type ReactNode } from 'react'
import {
  Adapt,
  Dialog,
  Paragraph,
  Sheet,
  View,
  YStack,
  useWindowDimensions,
} from 'thestralui'
import { Button } from '../components/Button'

type PanelProps = {
  id: string
  label: string
  mode?: 'fit' | 'percent' | 'constant'
  snapPoints?: number[]
  scroll?: boolean
  toggle?: boolean
  children: ReactNode | ((clicks: number) => ReactNode)
}

function Panel({
  id,
  label,
  mode = 'fit',
  snapPoints,
  scroll,
  toggle,
  children,
}: PanelProps) {
  const [visible, setVisible] = useState(false)
  const [clicks, setClicks] = useState(0)
  const content = (
    <>
      {typeof children === 'function' ? children(clicks) : children}
      <Button testID={`${id}-close`} onPress={() => setVisible(false)}>
        Dismiss
      </Button>
    </>
  )
  return (
    <>
      <Button
        testID={toggle ? 'rapid-toggle-trigger' : `${id}-trigger`}
        onPress={() => {
          if (toggle) setClicks((previous) => previous + 1)
          setVisible((previous) => (toggle ? !previous : true))
        }}
      >
        {label}
      </Button>
      <Sheet
        modal
        open={visible}
        onOpenChange={setVisible}
        snapPoints={snapPoints}
        snapPointsMode={mode}
        dismissOnSnapToBottom
        zIndex={100000}
        transition="medium"
      >
        <Sheet.Overlay
          testID={`${id}-overlay`}
          bg="color"
          transition="lazy"
          opacity="0.5 enter:0 exit:0"
        />
        <Sheet.Handle testID={`${id}-handle`} />
        <Sheet.Container testID={`${id}-frame`} padding="4">
          <Sheet.Background />
          {scroll ? (
            <Sheet.ScrollView testID={`${id}-scrollview`}>{content}</Sheet.ScrollView>
          ) : (
            content
          )}
        </Sheet.Container>
      </Sheet>
    </>
  )
}

function ResizableContent() {
  const [size, resize] = useState<'small' | 'medium' | 'large'>('small')
  return (
    <Panel id="dynamic-content" label="Change content height">
      <Paragraph testID="dynamic-content-size">Content size: {size}</Paragraph>
      {size === 'small' && <Paragraph>Summary row</Paragraph>}
      {size === 'medium' && (
        <YStack gap="2">
          <Paragraph>Record</Paragraph>
          <Paragraph>Owner</Paragraph>
          <Paragraph>Status</Paragraph>
        </YStack>
      )}
      {size === 'large' && (
        <YStack gap="2">
          <Paragraph>Record</Paragraph>
          <Paragraph>Owner</Paragraph>
          <Paragraph>Status</Paragraph>
          <Paragraph>Created</Paragraph>
          <Paragraph>Updated</Paragraph>
          <Paragraph>Revision</Paragraph>
        </YStack>
      )}
      <YStack flexDirection="row" flexWrap="wrap" gap="2">
        {(['small', 'medium', 'large'] as const).map((next) => (
          <Button
            key={next}
            testID={`dynamic-content-${next}`}
            onPress={() => resize(next)}
          >
            {next}
          </Button>
        ))}
      </YStack>
    </Panel>
  )
}

function ShortList() {
  return (
    <Panel id="scrollview-fit" label="Fit a short list" scroll>
      <YStack gap="3" padding="2">
        <Paragraph>Four records</Paragraph>
        <Paragraph>Rows occupy their intrinsic height.</Paragraph>
        {Array.from({ length: 4 }, (_, i) => (
          <Paragraph key={i} testID={`scrollview-fit-item-${i}`}>
            Record {i + 1}
          </Paragraph>
        ))}
      </YStack>
    </Panel>
  )
}

function LongList() {
  return (
    <Panel id="scrollview-fit-tall" label="Fit a long list" scroll>
      <YStack gap="3" padding="2">
        <Paragraph>Forty records</Paragraph>
        <Paragraph>The list scrolls beneath the handle.</Paragraph>
        {Array.from({ length: 40 }, (_, i) => (
          <View
            key={i}
            testID={`scrollview-fit-tall-item-${i}`}
            minHeight={44}
            padding="2"
          >
            <Paragraph>Record {i + 1}</Paragraph>
          </View>
        ))}
      </YStack>
    </Panel>
  )
}

function AdaptivePanel() {
  return (
    <Dialog modal>
      <Dialog.Trigger asChild>
        <Button testID="adapted-dialog-trigger">Open details</Button>
      </Dialog.Trigger>
      <Adapt platform="web" when="max-sm">
        <Sheet
          modal
          snapPointsMode="fit"
          dismissOnSnapToBottom
          transition="medium"
          zIndex={200000}
        >
          <Sheet.Handle testID="adapted-sheet-handle" />
          <Sheet.Container testID="adapted-sheet-frame" padding="4" gap="2">
            <Sheet.Background />
            <Adapt.Contents />
          </Sheet.Container>
          <Sheet.Overlay
            testID="adapted-sheet-overlay"
            transition="lazy"
            bg="color"
            opacity="0.5 enter:0 exit:0"
          />
        </Sheet>
      </Adapt>
      <Dialog.Portal>
        <Dialog.Overlay transition="quick" bg="color" opacity="0.5 enter:0 exit:0" />
        <Dialog.Content
          width={400}
          padding="6"
          transition="quick"
          x="enter:0 exit:0"
          y="enter:-20px exit:10px"
          scale="enter:0.9 exit:0.95"
          opacity="enter:0 exit:0"
        >
          <YStack testID="adapted-dialog-content" gap="3">
            <Dialog.Title>Record details</Dialog.Title>
            <Dialog.Description>Selected record information</Dialog.Description>
            <Paragraph>Details stay inside the responsive surface.</Paragraph>
            <Dialog.Close asChild>
              <Button testID="adapted-dialog-close">Done</Button>
            </Dialog.Close>
          </YStack>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}

// The background must cover the area below the panel while the portal measures
// its content. The absolute layers must contribute no intrinsic height.
function CappedAdaptiveList() {
  const { height } = useWindowDimensions()
  const maxHeight = Math.round(height * 0.86)
  return (
    <Dialog modal>
      <Dialog.Trigger asChild>
        <Button testID="repro-3pc-trigger">Open capped list</Button>
      </Dialog.Trigger>
      <Adapt platform="web" when="max-xs">
        <Sheet
          modal
          snapPointsMode="fit"
          transition="medium"
          zIndex={250000}
          dismissOnSnapToBottom
          moveOnKeyboardChange
        >
          <Sheet.Overlay
            testID="repro-3pc-overlay"
            bg="color-5"
            opacity="0.5 enter:0 exit:0"
          />
          <Sheet.Container testID="repro-3pc-frame" overflow="hidden">
            <Sheet.Background
              bg="color-2"
              borderRadius={32}
              borderBottomRightRadius={0}
              borderBottomLeftRadius={0}
            />
            <YStack
              position="absolute"
              inset={0}
              opacity={0.2}
              bg="color-11"
              borderWidth={2}
              borderTopLeftRadius={33}
              borderTopRightRadius={33}
            />
            <View
              position="absolute"
              inset={0}
              bg="color-2"
              opacity={0.5}
              borderTopLeftRadius={33}
              borderTopRightRadius={33}
            />
            <YStack
              position="absolute"
              inset={0}
              borderWidth={1}
              borderColor="color-11"
              opacity={0.25}
              borderTopLeftRadius={33}
              borderTopRightRadius={33}
            />
            <Sheet.ScrollView
              testID="repro-3pc-scrollview"
              maxHeight={maxHeight}
              keyboardShouldPersistTaps="handled"
            >
              <YStack gap="3" padding="4">
                <Adapt.Contents />
              </YStack>
            </Sheet.ScrollView>
          </Sheet.Container>
        </Sheet>
      </Adapt>
      <Dialog.Portal>
        <Dialog.Overlay transition="quick" bg="color" opacity="0.5 enter:0 exit:0" />
        <Dialog.Content
          width={400}
          padding="6"
          transition="quick"
          x="enter:0 exit:0"
          y="enter:-20px exit:10px"
          scale="enter:0.9 exit:0.95"
          opacity="enter:0 exit:0"
        >
          <Dialog.Title>Record list</Dialog.Title>
          <YStack gap="3" py="2">
            {Array.from({ length: 40 }, (_, index) => (
              <View
                testID={`repro-3pc-item-${index}`}
                key={index}
                minHeight={60}
                padding="3"
              >
                <Paragraph>Record {index + 1}</Paragraph>
              </View>
            ))}
          </YStack>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}

export function SheetSnapPointsFitCase() {
  return (
    <YStack padding="4" gap="3">
      <AdaptivePanel />
      <Panel id="standalone-fit" label="Intrinsic height">
        <Paragraph>Fit the content</Paragraph>
      </Panel>
      <Panel
        id="standalone-percent"
        label="Percentage stops"
        mode="percent"
        snapPoints={[50, 25]}
      >
        <Paragraph>Half or quarter of the viewport</Paragraph>
      </Panel>
      <Panel
        id="standalone-constant"
        label="Fixed stops"
        mode="constant"
        snapPoints={[300, 200]}
      >
        <Paragraph>300 and 200 pixel stops</Paragraph>
      </Panel>
      <Panel id="rapid" label="Toggle fit panel" toggle>
        {(clicks) => <Paragraph>Toggle count: {clicks}</Paragraph>}
      </Panel>
      <ResizableContent />
      <ShortList />
      <LongList />
      <CappedAdaptiveList />
    </YStack>
  )
}
