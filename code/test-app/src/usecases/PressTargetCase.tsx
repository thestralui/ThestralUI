import { useState } from 'react'
import type { LayoutChangeEvent } from 'react-native'
import { Button, Dialog, Switch, Tabs, Text, YStack, isWeb } from 'thestralui'

function ReviewCaption() {
  return <Text>Finish review</Text>
}

// Android reports layout in density-scaled floats (40 dp arrives as 40.0000152…); show
// whole and hundredth values so the frame reads as authored without hiding a real offset.
const frameText = ({ width, height }: { width: number; height: number }) =>
  `${Number(width.toFixed(2))}x${Number(height.toFixed(2))}`

export function PressTargetCase() {
  const [saved, setSaved] = useState(false)
  const [count, setCount] = useState(0)
  const [tab, setTab] = useState('nearby')
  const [alerts, setAlerts] = useState(false)
  const [buttonFrame, setButtonFrame] = useState('')
  const [tabFrame, setTabFrame] = useState('')
  const buttonLayout = isWeb
    ? undefined
    : {
        onLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) =>
          setButtonFrame(frameText(layout)),
      }

  return (
    <YStack padding="6" paddingTop={72} gap="3" items="flex-start">
      <Button testID="trip-button" aria-pressed={saved} onPress={() => setSaved(!saved)}>
        <Text>{saved ? 'Saved trip' : 'Save trip'}</Text>
      </Button>
      <YStack width={64} height={64} items="center" justify="center" testID="count-area">
        <Button
          testID="count-button"
          aria-label="Add trip"
          width={16}
          height={16}
          minWidth={0}
          minHeight={0}
          padding={0}
          {...buttonLayout}
          onPress={() => setCount((value) => value + 1)}
        >
          <Text fontSize={8}>+</Text>
        </Button>
      </YStack>
      <Text testID="trip-count">{count}</Text>
      <Tabs value={tab} onValueChange={setTab}>
        <YStack width={144} height={64} items="center" justify="center" testID="tab-area">
          <Tabs.List>
            {['nearby', 'saved'].map((value) => (
              <Tabs.Tab
                key={value}
                value={value}
                testID={`trip-tab-${value}`}
                width={64}
                height={40}
                minHeight={0}
                padding={0}
                onLayout={({ nativeEvent: { layout } }) => setTabFrame(frameText(layout))}
              >
                <Text>{value}</Text>
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </YStack>
        {['nearby', 'saved'].map((value) => (
          <Tabs.Content
            key={value}
            value={value}
            forceMount={isWeb}
            display={tab === value ? 'flex' : 'none'}
          >
            <Text testID={`${value}-trips`}>
              {value === 'nearby' ? 'Nearby trips' : 'Saved trips'}
            </Text>
          </Tabs.Content>
        ))}
      </Tabs>
      <Text testID="visual-frames">{`${buttonFrame} ${tabFrame}`}</Text>
      {!isWeb && (
        <>
          <YStack
            width={80}
            height={64}
            borderWidth={3}
            borderColor="transparent"
            style={{ direction: 'rtl' }}
            items="center"
            justify="center"
            testID="alerts-area"
          >
            <Switch
              native
              testID="alerts-switch"
              aria-label="Trip alerts"
              checked={alerts}
              onCheckedChange={setAlerts}
            />
          </YStack>
          <Text testID="alerts-state">{alerts ? 'Enabled' : 'Disabled'}</Text>
          <Dialog>
            <Dialog.Close testID="review-close">
              <ReviewCaption />
            </Dialog.Close>
          </Dialog>
        </>
      )}
    </YStack>
  )
}
