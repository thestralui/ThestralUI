import { useState } from 'react'
import { Check } from '@thestralui/local-icons'
import { getPortal } from '@thestralui/native'
import { Adapt, Popover, Text, YStack } from 'thestralui'
import { Button } from '../components/Button'
import { Select } from '../components/Select'
import { Sheet } from '../components/Sheet'

const fruits = ['Apple', 'Pear', 'Blackberry']
export function NativePortalTest() {
  const [fruit, choose] = useState('apple')
  const [visible, show] = useState(false)
  const [sheetSettled, setSheetSettled] = useState(false)
  const { type } = getPortal().state
  return (
    <YStack padding="4" gap="4">
      <Text testID="portal-status">
        {type === 'teleport'
          ? 'Using teleport (best)'
          : type === 'legacy'
            ? 'Using legacy RN shims'
            : 'Not enabled (Gorhom fallback)'}
      </Text>
      <Select
        value={fruit}
        onValueChange={choose}
        disablePreventBodyScroll
        zIndex={200000}
      >
        <Select.Trigger
          aria-label="Choose a fruit"
          testID="native-portal-select-trigger"
          maxWidth={220}
        >
          <Select.Value placeholder="Fruit" />
          <Select.Icon />
        </Select.Trigger>
        <Adapt when={true}>
          <Sheet modal dismissOnSnapToBottom transition="medium">
            <Sheet.Overlay transition="lazy" bg="shadow-color" opacity="enter:0 exit:0" />
            <Sheet.Container>
              <Sheet.Background />
              <Sheet.ScrollView>
                <Adapt.Contents />
              </Sheet.ScrollView>
            </Sheet.Container>
          </Sheet>
        </Adapt>
        <Select.Content>
          <Select.Viewport>
            <Select.Group>
              <Select.Label>Fruit</Select.Label>
              {fruits.map((label) => {
                const value = label.toLowerCase()
                return (
                  <Select.Item
                    key={value}
                    value={value}
                    testID={`native-portal-select-option-${value}`}
                  >
                    <Select.ItemText>{label}</Select.ItemText>
                    <Select.ItemIndicator>
                      <Check size={16} />
                    </Select.ItemIndicator>
                  </Select.Item>
                )
              })}
            </Select.Group>
          </Select.Viewport>
        </Select.Content>
      </Select>
      <Popover>
        <Popover.Trigger asChild>
          <Button testID="native-portal-popover-trigger">Open Popover</Button>
        </Popover.Trigger>
        <Popover.Content
          testID="native-portal-popover-content"
          bg="background"
          padding="4"
          y="enter:-10px exit:-10px"
          opacity="enter:0 exit:0"
        >
          <Popover.Arrow />
          <Text testID="native-portal-popover-text">Popover content works!</Text>
          <Popover.Close asChild>
            <Button testID="native-portal-popover-close">Close</Button>
          </Popover.Close>
        </Popover.Content>
      </Popover>
      <Button testID="native-portal-sheet-trigger" onPress={() => show(true)}>
        Open Sheet
      </Button>
      <Sheet
        modal
        open={visible}
        onOpenChange={show}
        transition="medium"
        dismissOnSnapToBottom
        onTransition={({ phase, cause, finished }) => {
          setSheetSettled(phase === 'end' && finished === true && cause !== 'close')
        }}
      >
        <Sheet.Overlay bg="shadow-color" transition="lazy" opacity="enter:0 exit:0" />
        <Sheet.Container testID="native-portal-sheet-frame" padding="4">
          <Sheet.Background
            testID={sheetSettled ? 'native-portal-sheet-settled' : undefined}
          />
          <Text testID="native-portal-sheet-text">Sheet content works!</Text>
          <Button testID="native-portal-sheet-close" onPress={() => show(false)}>
            Close Sheet
          </Button>
        </Sheet.Container>
      </Sheet>
    </YStack>
  )
}
